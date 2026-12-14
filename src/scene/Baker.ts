import * as THREE from 'three'
import { BAKE_NOISE, COMMON } from './glsl.ts'
import { SURFACES, type Surface, type SurfaceId } from './surfaces.ts'

const TILE = 512

interface Job {
  id: SurfaceId
  target: THREE.WebGLRenderTarget
  material: THREE.ShaderMaterial
  tile: number
  columns: number
  tiles: number
}

/** Renders procedural surface maps in small tiles so no single frame stalls the GPU. */
export class Baker {
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>(new THREE.PlaneGeometry(2, 2))
  private readonly targets = new Map<SurfaceId, THREE.WebGLRenderTarget>()
  private jobs: Job[]

  private readonly renderer: THREE.WebGLRenderer

  constructor(renderer: THREE.WebGLRenderer, land: THREE.Texture, scale: number) {
    this.renderer = renderer
    this.quad.frustumCulled = false
    this.scene.add(this.quad)
    this.jobs = (Object.entries(SURFACES) as [SurfaceId, Surface][]).map(([id, surface]) => {
      const width = surface.width * scale
      const target = new THREE.WebGLRenderTarget(width, width / 2, {
        depthBuffer: false,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      })
      this.targets.set(id, target)
      const columns = Math.max(1, width / TILE)
      const material = new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        blending: THREE.NoBlending,
        uniforms: surface.usesLand ? { uLand: { value: land } } : {},
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `${COMMON}${BAKE_NOISE}${surface.source}
          varying vec2 vUv;
          void main() {
            float ph = vUv.x * TAU, th = (1.0 - vUv.y) * PI;
            vec3 p = vec3(-cos(ph) * sin(th), cos(th), sin(ph) * sin(th));
            gl_FragColor = clamp(surface(p, (vUv.y - 0.5) * 180.0, (vUv.x - 0.5) * 360.0), 0.0, 1.0);
          }`,
      })
      return { id, target, material, tile: 0, columns, tiles: columns * Math.max(1, width / 2 / TILE) }
    })
  }

  texture(id: SurfaceId): THREE.Texture {
    return this.targets.get(id)!.texture
  }

  ready(id: SurfaceId): boolean {
    return !this.jobs.some((job) => job.id === id)
  }

  get done(): boolean {
    return this.jobs.length === 0
  }

  /** Renders one tile of the given map. */
  step(id: SurfaceId): void {
    const job = this.jobs.find((j) => j.id === id)
    if (!job) return
    const x = (job.tile % job.columns) * TILE
    const y = Math.floor(job.tile / job.columns) * TILE
    job.tile++
    const finished = job.tile === job.tiles
    job.target.scissorTest = true
    job.target.scissor.set(x, y, TILE, TILE)
    job.target.texture.generateMipmaps = finished
    this.quad.material = job.material
    this.renderer.setRenderTarget(job.target)
    this.renderer.render(this.scene, this.camera)
    this.renderer.setRenderTarget(null)
    if (finished) {
      job.material.dispose()
      this.jobs = this.jobs.filter((j) => j !== job)
    }
  }

  dispose(): void {
    for (const job of this.jobs) job.material.dispose()
    for (const target of this.targets.values()) target.dispose()
    this.quad.geometry.dispose()
  }
}
