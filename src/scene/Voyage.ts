import * as THREE from 'three'
import type { ResolvedShot } from '../data/shots.ts'
import { WORLD_IDS, worldIndex, type WorldId } from '../data/worlds.ts'
import { read, type Chart, type Telemetry } from '../journey/chart.ts'
import { mix, smooth } from '../journey/timeline.ts'
import { Baker } from './Baker.ts'
import { BODIES, SUN_RADIUS, type PlanetId } from './bodies.ts'
import {
  coronaMaterial, dustMaterial, fieldMaterial, glareMaterial, orbitMaterial, rockMaterial, skyMaterial, starMaterial, sunMaterial,
  type Shared,
} from './materials.ts'
import { Planet } from './Planet.ts'
import { asteroidBelt, dustGeometry, fieldGeometry, noiseTexture, orbitGeometry, starGeometry } from './props.ts'
import type { SurfaceId } from './surfaces.ts'

interface Options {
  /** No flight, no idle motion: one frame per shot. */
  calm: boolean
  onFrame: (telemetry: Telemetry) => void
  onReady: () => void
  /** The device cannot keep up even at the lowest resolution. */
  onStruggle: () => void
}

const FOV = 40
const DUST_BOX = 160
const CORONA = 5
const UP = new THREE.Vector3(0, 1, 0)
const PLANET_IDS = WORLD_IDS.filter((id): id is PlanetId => id !== 'sun')
const { degToRad, damp, clamp } = THREE.MathUtils

/** Owns the WebGL scene and flies one camera from the Sun to Neptune as the page scrolls. */
export class Voyage {
  private readonly canvas: HTMLCanvasElement
  private readonly options: Options
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.8, 16000)
  private readonly baker: Baker
  private readonly shared: Shared = { uNoise: { value: noiseTexture() }, uTime: { value: 0 } }
  private readonly planets: Record<PlanetId, Planet>
  private readonly sun: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  private readonly corona: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly glare: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  private readonly stars: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly dust: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly field: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>
  private readonly land: THREE.Texture
  private landLoaded = false

  private chart: Chart = { shots: [], stops: [] }
  private portrait = false
  /** Small phones: planets shrink to leave the copy its own ground. */
  private short = false
  private scroll = -1
  private readonly pointer = new THREE.Vector2()
  private readonly lean = new THREE.Vector2()
  private reveal = 0
  private revealTarget = 0
  private frame = 0
  private last = 0
  private ignition = 0
  private ready = false
  private dirty = true
  private running = false
  private pixelRatio: number
  private slowFrames = 0
  private readonly previous = new THREE.Vector3()
  private readonly velocity = new THREE.Vector3()
  private readonly abort = new AbortController()

  constructor(canvas: HTMLCanvasElement, options: Options) {
    this.canvas = canvas
    this.options = options
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    const compact = Math.min(window.innerWidth, window.innerHeight) < 700 || matchMedia('(pointer: coarse)').matches
    this.pixelRatio = Math.min(window.devicePixelRatio, compact ? 2 : 1.75)

    this.land = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}earth-land.png`, () => (this.landLoaded = true))
    this.land.wrapS = THREE.RepeatWrapping
    this.baker = new Baker(this.renderer, this.land, compact ? 0.5 : 1)

    const sphere = new THREE.SphereGeometry(1, 192, 128)
    const planets = {} as Record<PlanetId, Planet>
    for (const id of PLANET_IDS) {
      planets[id] = new Planet(BODIES[id], this.shared, this.baker, sphere)
      this.scene.add(planets[id].group, new THREE.LineLoop(orbitGeometry(BODIES[id].orbit), orbitMaterial()))
    }
    this.planets = planets

    this.sun = new THREE.Mesh(sphere, sunMaterial(this.shared))
    this.sun.scale.setScalar(SUN_RADIUS)
    const plane = new THREE.PlaneGeometry(2, 2)
    this.corona = new THREE.Mesh(plane, coronaMaterial(this.shared, CORONA))
    this.corona.scale.setScalar(SUN_RADIUS * CORONA)
    this.glare = new THREE.Mesh(plane, glareMaterial())

    this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), skyMaterial(this.baker.texture('milkyWay')))
    this.sky.renderOrder = -2
    this.stars = new THREE.Points(starGeometry(compact ? 4500 : 9000), starMaterial(this.shared, this.pixelRatio))
    this.dust = new THREE.LineSegments(dustGeometry(compact ? 350 : 900), dustMaterial(DUST_BOX))
    this.dust.visible = !options.calm
    for (const object of [this.sky, this.stars, this.dust]) object.frustumCulled = false

    this.field = new THREE.LineSegments(fieldGeometry(), fieldMaterial(this.shared, '#7ff3f0'))
    this.placeField(planets.uranus)
    const belt = asteroidBelt(planets.mars.centre, planets.jupiter.centre, compact ? 260 : 620, rockMaterial())
    this.scene.add(this.sun, this.corona, this.glare, this.sky, this.stars, this.dust, this.field, belt)

    const { signal } = this.abort
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return
        this.pointer.set((event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1)
      },
      { signal, passive: true },
    )
    document.addEventListener('visibilitychange', () => (document.hidden ? this.pause() : this.start()), { signal })
    this.start()
  }

  /** Call again after anything that changes the page layout. */
  layout(chart: Chart): void {
    const { clientWidth: width, clientHeight: height } = this.canvas
    if (!width || !height) return
    this.chart = chart
    this.portrait = width / height < 0.86
    this.short = height < 720
    this.camera.aspect = width / height
    this.resize()
  }

  showRadar(on: boolean): void {
    this.revealTarget = on ? 1 : 0
    this.dirty = true
  }

  start(): void {
    if (this.running) return
    this.running = true
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.tick)
  }

  pause(): void {
    this.running = false
    cancelAnimationFrame(this.frame)
  }

  dispose(): void {
    this.pause()
    this.abort.abort()
    this.baker.dispose()
    this.land.dispose()
    this.shared.uNoise.value.dispose()
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
        object.geometry.dispose()
        object.material.dispose()
      }
    })
    this.renderer.dispose()
  }

  private resize(): void {
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false)
    this.stars.material.uniforms.uPixelRatio.value = this.pixelRatio
    this.dirty = true
  }

  /** Uranus's field is tilted 59 degrees from its spin axis and misses the planet's centre by a third of its radius. */
  private placeField(uranus: Planet): void {
    const axis = uranus.axis.clone().applyAxisAngle(uranus.toSun, degToRad(59))
    this.field.quaternion.setFromUnitVectors(UP, axis)
    this.field.position.copy(uranus.centre).addScaledVector(axis, uranus.body.radius * 0.31)
    this.field.scale.setScalar(uranus.body.radius)
  }

  private readonly tick = (now: number) => {
    if (!this.running) return
    this.frame = requestAnimationFrame(this.tick)
    const elapsed = (now - this.last) / 1000
    const dt = Math.min(elapsed, 0.1)
    this.last = now
    const { calm } = this.options

    if (!this.baker.done) {
      this.bake()
      this.dirty = true
    } else if (!calm) {
      this.adapt(elapsed)
    }

    const target = window.scrollY
    const before = this.scroll
    this.scroll = this.scroll < 0 || calm ? target : damp(this.scroll, target, 9, dt)
    if (Math.abs(this.scroll - target) < 0.2) this.scroll = target
    if (calm && !this.dirty && before === this.scroll) return
    this.dirty = false

    if (!calm) {
      this.shared.uTime.value += dt
      this.lean.set(damp(this.lean.x, this.pointer.x, 2.5, dt), damp(this.lean.y, this.pointer.y, 2.5, dt))
    }
    this.ignition = calm ? 1 : Math.min(1, this.ignition + (this.ready ? dt / 2.4 : 0))
    this.reveal = calm ? this.revealTarget : damp(this.reveal, this.revealTarget, 2.6, dt)

    this.fly(calm ? 0 : dt)
    this.renderer.render(this.scene, this.camera)

    if (!this.ready && this.baker.ready('milkyWay')) {
      this.ready = true
      this.options.onReady()
    }
  }

  private bake(): void {
    if (!this.landLoaded) return
    // Nearest worlds first, so a deep link into Saturn does not wait for Mercury.
    const here = this.chart.shots.length ? worldIndex(read(this.chart, window.scrollY, true).world) : 0
    const away = (id: PlanetId) => Math.abs(worldIndex(id) - here - 0.1)
    const order: SurfaceId[] = ['milkyWay', ...[...PLANET_IDS].sort((a, b) => away(a) - away(b)).flatMap((id) => this.planets[id].surfaces)]
    const next = order.find((id) => !this.baker.ready(id))
    if (next) this.baker.step(next)
  }

  /** Trades resolution for frame rate on slow GPUs, then hands over to still images. */
  private adapt(elapsed: number): void {
    if (elapsed > 0.5) return
    this.slowFrames = clamp(this.slowFrames + (elapsed > 1 / 38 ? 1 : -0.5), 0, 50)
    if (this.slowFrames < 45) return
    this.slowFrames = 0
    if (this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.7, this.pixelRatio * 0.8)
      this.resize()
    } else if (elapsed > 1 / 14) {
      this.options.onStruggle()
    }
  }

  private radiusOf(world: WorldId): number {
    return world === 'sun' ? SUN_RADIUS : this.planets[world].body.radius
  }

  private centreOf(world: WorldId): THREE.Vector3 {
    return world === 'sun' ? this.sun.position : this.planets[world].centre
  }

  private distanceFor({ world, size }: ResolvedShot): number {
    const half = Math.tan(degToRad(FOV / 2)) * (this.portrait ? Math.min(this.camera.aspect, this.short ? 0.33 : 0.5) : Math.min(1, this.camera.aspect / 1.6))
    return this.radiusOf(world) / Math.sin(Math.atan(size * half))
  }

  private place(out: THREE.Vector3, world: WorldId, phase: number, elevation: number, distance: number): THREE.Vector3 {
    const p = degToRad(phase + this.lean.x * 2.2)
    const e = degToRad(elevation + this.lean.y * 1.6)
    // The Sun has no sunward side, so leave it in the direction of Mercury.
    const planet = this.planets[world === 'sun' ? 'mercury' : world]
    const sign = world === 'sun' ? -1 : 1
    return out
      .copy(this.centreOf(world))
      .addScaledVector(planet.toSun, Math.cos(e) * Math.cos(p) * distance * sign)
      .addScaledVector(planet.along, Math.cos(e) * Math.sin(p) * distance)
      .addScaledVector(UP, Math.sin(e) * distance)
  }

  private fly(dt: number): void {
    if (!this.chart.shots.length) return
    const telemetry = read(this.chart, this.scroll, this.options.calm)
    const { from: a, to: b, framing: s, flight: e } = telemetry
    const { camera } = this

    if (a.world === b.world) {
      const distance = Math.exp(mix(Math.log(this.distanceFor(a)), Math.log(this.distanceFor(b)), e))
      this.place(camera.position, a.world, mix(a.phase, b.phase, e), mix(a.elevation, b.elevation, e), distance)
      camera.lookAt(this.centreOf(a.world))
    } else {
      const start = this.place(new THREE.Vector3(), a.world, a.phase, a.elevation, this.distanceFor(a))
      const end = this.place(new THREE.Vector3(), b.world, b.phase, b.elevation, this.distanceFor(b))
      camera.position.lerpVectors(start, end, e)
      this.avoid(a.world)
      this.avoid(b.world)
      camera.lookAt(this.centreOf(b.world))
      const ahead = camera.quaternion.clone()
      camera.lookAt(this.centreOf(a.world))
      camera.quaternion.slerp(ahead, smooth(clamp((s - 0.08) / 0.5, 0, 1)))
    }
    camera.rotateZ(degToRad(mix(a.roll, b.roll, s)))

    // An off-axis projection moves the planet around the frame without distorting it.
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = -mix(a.at[0], b.at[0], s)
    camera.projectionMatrix.elements[9] = -mix(a.at[1], b.at[1], s)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()

    this.animate(dt, mix(a.field, b.field, s))

    this.options.onFrame(telemetry)
  }

  /** Keeps the flight path outside a body. */
  private avoid(world: WorldId): void {
    const centre = this.centreOf(world)
    const clearance = this.radiusOf(world) * 1.3
    const offset = this.camera.position.clone().sub(centre)
    if (offset.length() < clearance) this.camera.position.copy(centre).add(offset.setLength(clearance))
  }

  private animate(dt: number, field: number): void {
    const { position } = this.camera
    for (const id of PLANET_IDS) this.planets[id].update(dt, position)
    this.planets.venus.reveal = this.reveal

    const glow = smooth(this.ignition)
    const sunDistance = position.length()
    this.sun.material.uniforms.uIgnite.value = glow
    this.corona.material.uniforms.uIgnite.value = glow
    this.corona.material.uniforms.uLimb.value = sunDistance / Math.sqrt(sunDistance ** 2 - SUN_RADIUS ** 2)
    this.corona.lookAt(position)
    this.glare.lookAt(position)
    const far = clamp((sunDistance - 500) / 900, 0, 1)
    this.glare.scale.setScalar(Math.max(SUN_RADIUS * 4, sunDistance * 0.24))
    this.glare.material.uniforms.uAmount.value = far * 0.9
    this.glare.visible = far > 0
    this.sky.material.uniforms.uFade.value = this.ready ? glow : 0

    this.field.visible = field > 0.01
    this.field.material.uniforms.uOpacity.value = field

    this.velocity.copy(position).sub(this.previous).divideScalar(Math.max(dt, 1 / 240))
    this.previous.copy(position)
    const speed = this.velocity.length()
    this.dust.material.uniforms.uVelocity.value.copy(this.velocity).setLength(clamp(speed * 0.045, 0.12, 26))
    this.dust.material.uniforms.uAmount.value = clamp(0.06 + speed / 900, 0, 0.62) * glow
  }
}
