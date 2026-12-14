import * as THREE from 'three'
import type { WorldId } from '../data/worlds.ts'
import type { PlanetLook, RingSpec } from './materials.ts'
import type { SurfaceId } from './surfaces.ts'

export type PlanetId = Exclude<WorldId, 'sun'>

interface Moon {
  radius: number
  orbit: number
  /** Starting angle and speed in degrees and degrees per second. */
  angle: number
  speed: number
  tint: string
  gain: number
}

export interface Body {
  /** Scene units. Sizes and distances are compressed, order and character are not. */
  radius: number
  orbit: number
  /** Heliocentric longitude in degrees. */
  angle: number
  /** Rotation axis as components along [towards Sun, up, along orbit]. */
  axis: readonly [number, number, number]
  /** Rotation on arrival in degrees, then degrees per second. */
  spin: number
  spinSpeed: number
  map: SurfaceId
  aux?: SurfaceId
  look: PlanetLook
  air?: { height: number; color: string; strength: number }
  ring?: { kind: 'saturn' | 'uranus'; color: string }
  moons?: readonly Moon[]
}

export const SUN_RADIUS = 60

export const BODIES: Record<PlanetId, Body> = {
  mercury: {
    radius: 4, orbit: 420, angle: 0, axis: [0, 1, 0.02], spin: 40, spinSpeed: 0.25, map: 'mercury',
    look: { bump: 7, grain: 0.34, gain: 1.12 },
  },
  venus: {
    radius: 9, orbit: 760, angle: 34, axis: [0.04, 1, 0], spin: 0, spinSpeed: -0.5, map: 'venus', aux: 'venusRadar',
    look: { bump: 6, haze: 0.16, air: '#ffd58a', airAmount: 0.62, kind: 'venus', gain: 0.95 },
    air: { height: 1.1, color: '#ffc76a', strength: 1 },
  },
  earth: {
    radius: 9.5, orbit: 1120, angle: 62, axis: [0.12, 0.918, 0.38], spin: 175, spinSpeed: 0.35, map: 'earth', aux: 'earthAux',
    look: { bump: 2.6, haze: 0.1, air: '#5ea8ff', airAmount: 0.85, kind: 'earth', gain: 1.1 },
    air: { height: 1.09, color: '#4d9dff', strength: 1.25 },
    moons: [{ radius: 0.27, orbit: 5.2, angle: 208, speed: 0.12, tint: '#d8d4cf', gain: 1 }],
  },
  mars: {
    radius: 6, orbit: 1520, angle: 92, axis: [0.2, 0.905, -0.36], spin: 36, spinSpeed: 0.35, map: 'mars',
    look: { bump: 18, haze: 0.05, air: '#e9a67c', airAmount: 0.42, grain: 0.3, gain: 0.86 },
    air: { height: 1.045, color: '#e39a75', strength: 0.5 },
  },
  jupiter: {
    radius: 46, orbit: 2500, angle: 124, axis: [0.03, 1, 0.04], spin: -102, spinSpeed: 0.55, map: 'jupiter',
    look: { haze: 0.07, air: '#e8c39a', airAmount: 0.36, gain: 0.62 },
    air: { height: 1.03, color: '#d9a878', strength: 0.35 },
    moons: [
      { radius: 0.026, orbit: 1.62, angle: 118, speed: 1.1, tint: '#f3d98a', gain: 1.7 },
      { radius: 0.023, orbit: 2.1, angle: 64, speed: 0.7, tint: '#f4f1ea', gain: 1.9 },
      { radius: 0.037, orbit: 2.75, angle: 152, speed: 0.45, tint: '#cbbba6', gain: 1.3 },
      { radius: 0.034, orbit: 3.5, angle: 82, speed: 0.3, tint: '#8f8477', gain: 1 },
    ],
  },
  saturn: {
    radius: 37, orbit: 3500, angle: 152, axis: [0.3, 0.92, 0.24], spin: 0, spinSpeed: 0.5, map: 'saturn',
    look: { haze: 0.08, air: '#ead6a6', airAmount: 0.4, gain: 1.05 },
    air: { height: 1.03, color: '#d8bf8c', strength: 0.3 },
    ring: { kind: 'saturn', color: '#eadbbd' },
  },
  uranus: {
    radius: 21, orbit: 4400, angle: 178, axis: [0.62, 0.18, 0.76], spin: 0, spinSpeed: 0.4, map: 'uranus',
    look: { haze: 0.14, air: '#b4fbf7', airAmount: 0.5, gain: 0.85 },
    air: { height: 1.07, color: '#7fe6e8', strength: 0.75 },
    ring: { kind: 'uranus', color: '#b9cdd0' },
  },
  neptune: {
    radius: 20, orbit: 5200, angle: 200, axis: [0.16, 0.88, -0.44], spin: 64, spinSpeed: 0.5, map: 'neptune',
    look: { haze: 0.12, air: '#7d9bff', airAmount: 0.6, gain: 1.15 },
    air: { height: 1.08, color: '#5d78ff', strength: 1 },
  },
}

const step = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Deterministic 1D value noise, so ringlets look the same on every visit. */
function ripple(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const h = (n: number) => {
    const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
    return v - Math.floor(v)
  }
  return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f)
}

/** Opacity by distance from Saturn's centre in planet radii, after the Cassini occultation profiles. */
function saturnOpacity(r: number): number {
  const detail = ripple(r * 46) * 0.4 + ripple(r * 130) * 0.35 + ripple(r * 420) * 0.25
  if (r < 1.239) return 0.03 * step(1.11, 1.2, r)
  if (r < 1.527) return 0.07 + 0.2 * step(1.24, 1.52, r) * (0.35 + detail * 1.3)
  if (r < 1.951) return 0.66 + 0.16 * step(1.53, 1.7, r) + (detail - 0.5) * 0.62
  if (r < 2.027) return 0.05 + 0.1 * detail * step(1.95, 2, r)
  if (Math.abs(r - 2.214) < 0.005) return 0.02
  return (0.5 + (detail - 0.5) * 0.28) * (1 - step(2.262, 2.27, r))
}

function uranusOpacity(r: number): number {
  const lines: [at: number, width: number, alpha: number][] = [
    [1.637, 0.0016, 0.35], [1.652, 0.0016, 0.35], [1.666, 0.0016, 0.35], [1.75, 0.002, 0.5],
    [1.786, 0.002, 0.45], [1.834, 0.0016, 0.35], [1.863, 0.002, 0.4], [1.9, 0.002, 0.45], [2.0, 0.0055, 0.95],
  ]
  return lines.reduce((sum, [at, width, alpha]) => sum + alpha * Math.exp(-(((r - at) / width) ** 2)), 0)
}

export function ringSpec(kind: 'saturn' | 'uranus'): RingSpec {
  const [inner, outer, opacity] = kind === 'saturn' ? ([1.11, 2.28, saturnOpacity] as const) : ([1.6, 2.03, uranusOpacity] as const)
  const size = 2048
  const data = new Uint8Array(size * 4)
  for (let i = 0; i < size; i++) {
    const r = inner + ((outer - inner) * i) / (size - 1)
    const a = Math.min(1, Math.max(0, opacity(r)))
    data[i * 4] = 255 * Math.min(1, 0.5 + a * 0.42 + (ripple(r * 70) - 0.5) * 0.16)
    data[i * 4 + 3] = 255 * a
  }
  const texture = new THREE.DataTexture(data, size, 1)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return { texture, inner, outer }
}
