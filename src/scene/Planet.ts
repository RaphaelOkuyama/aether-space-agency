import * as THREE from 'three'
import type { Baker } from './Baker.ts'
import { ringSpec, type Body } from './bodies.ts'
import { airMaterial, planetMaterial, ringMaterial, type Shared } from './materials.ts'
import type { SurfaceId } from './surfaces.ts'

const UP = new THREE.Vector3(0, 1, 0)

/** One world: globe, atmosphere, rings and moons, placed on its orbit and lit by the Sun at the origin. */
export class Planet {
  readonly group = new THREE.Group()
  readonly centre: THREE.Vector3
  readonly toSun: THREE.Vector3
  readonly along: THREE.Vector3
  readonly axis: THREE.Vector3
  readonly surfaces: SurfaceId[]
  readonly body: Body
  private readonly baker: Baker
  private readonly globe: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>
  private readonly moons: { mesh: THREE.Mesh; centre: THREE.Vector3; angle: number; speed: number; orbit: number }[] = []
  private spin = 0

  constructor(body: Body, shared: Shared, baker: Baker, sphere: THREE.SphereGeometry) {
    this.body = body
    this.baker = baker
    const a = THREE.MathUtils.degToRad(body.angle)
    this.centre = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(body.orbit)
    this.toSun = this.centre.clone().normalize().negate()
    this.along = new THREE.Vector3().crossVectors(UP, this.toSun)
    this.axis = new THREE.Vector3()
      .addScaledVector(this.toSun, body.axis[0])
      .addScaledVector(UP, body.axis[1])
      .addScaledVector(this.along, body.axis[2])
      .normalize()
    this.surfaces = body.aux ? [body.map, body.aux] : [body.map]

    const ring = body.ring ? { ...ringSpec(body.ring.kind), normal: this.axis } : null
    this.globe = new THREE.Mesh(
      sphere,
      planetMaterial(shared, body.look, baker.texture(body.map), body.aux ? baker.texture(body.aux) : null, this.centre, ring),
    )
    this.globe.scale.setScalar(body.radius)
    const tilt = new THREE.Group()
    tilt.quaternion.setFromUnitVectors(UP, this.axis)
    tilt.add(this.globe)
    this.group.position.copy(this.centre)
    this.group.add(tilt)

    if (body.air) {
      const air = new THREE.Mesh(sphere, airMaterial(this.centre, body.radius, body.air.height, body.air.color, body.air.strength))
      air.scale.setScalar(body.radius * body.air.height)
      this.group.add(air)
    }
    if (ring && body.ring) {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(ring.inner, ring.outer, 256, 1),
        ringMaterial(shared, ring, this.centre, body.radius, this.axis, body.ring.color),
      )
      mesh.rotation.x = -Math.PI / 2
      mesh.scale.setScalar(body.radius)
      mesh.renderOrder = 2
      tilt.add(mesh)
    }
    for (const moon of body.moons ?? []) {
      const centre = new THREE.Vector3()
      const mesh = new THREE.Mesh(
        sphere,
        planetMaterial(shared, { bump: 5, tint: moon.tint, gain: moon.gain }, baker.texture('mercury'), null, centre, null),
      )
      mesh.scale.setScalar(moon.radius * body.radius)
      this.group.add(mesh)
      this.moons.push({ mesh, centre, angle: moon.angle, speed: moon.speed, orbit: moon.orbit * body.radius })
    }
    this.group.visible = false
  }

  set reveal(value: number) {
    this.globe.material.uniforms.uReveal.value = value
  }

  update(dt: number, camera: THREE.Vector3): void {
    this.group.visible = this.surfaces.every((id) => this.baker.ready(id))
    // Rotation restarts whenever the camera leaves, so each arrival meets the same face.
    const near = camera.distanceTo(this.centre) < this.body.radius * 26
    this.spin = near ? this.spin + this.body.spinSpeed * dt : 0
    this.globe.rotation.y = THREE.MathUtils.degToRad(this.body.spin + this.spin)
    const moonsReady = this.baker.ready('mercury')
    for (const moon of this.moons) {
      moon.angle += moon.speed * dt
      const a = THREE.MathUtils.degToRad(moon.angle)
      moon.mesh.visible = moonsReady
      moon.mesh.position
        .set(0, 0, 0)
        .addScaledVector(this.toSun, Math.cos(a) * moon.orbit)
        .addScaledVector(this.along, Math.sin(a) * moon.orbit)
      moon.centre.copy(this.centre).add(moon.mesh.position)
    }
  }
}
