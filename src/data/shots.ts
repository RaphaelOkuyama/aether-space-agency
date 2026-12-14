import type { WorldId } from './worlds.ts'

export interface Framing {
  /** Planet diameter as a fraction of viewport height (landscape, 16:10 or wider) or width (portrait, up to a 1:2 screen). */
  size: number
  /** Planet centre in normalised device coordinates, -1 to 1. */
  at: readonly [number, number]
  /** 0 to 1 black scrim between the scene and the copy. */
  dim?: number
  /** Sun-planet-camera angle in degrees. Positive lights the planet from the left. */
  phase?: number
  /** Camera height above the orbital plane in degrees. */
  elevation?: number
  roll?: number
}

export interface Shot extends Framing {
  world: WorldId
  phase: number
  elevation: number
  portrait: Framing
  /** Opacity of the magnetic field lines. */
  field?: number
}

/** Every `data-shot` element in the page names one of these, in document order. */
export const SHOTS = {
  'sun-arrival': {
    world: 'sun', size: 1.3, at: [0.52, -0.84], phase: 0, elevation: 10,
    portrait: { size: 1.2, at: [0.42, 0.06] },
  },
  'mercury-arrival': {
    world: 'mercury', size: 0.94, at: [0.47, -0.04], phase: -62, elevation: 12,
    portrait: { size: 0.86, at: [0.4, 0.18] },
  },
  'mercury-detail': {
    world: 'mercury', size: 0.62, at: [0, 0.17], phase: -90, elevation: 16,
    portrait: { size: 1.2, at: [0, 0.1], dim: 0.62 },
  },
  'venus-arrival': {
    world: 'venus', size: 1.34, at: [-0.66, -0.24], phase: 56, elevation: 12,
    portrait: { size: 0.88, at: [-0.42, 0.1] },
  },
  'venus-detail': {
    world: 'venus', size: 0.9, at: [-0.72, 0.04], phase: 34, elevation: 14,
    portrait: { size: 0.86, at: [0, 0.5], phase: 22 },
  },
  'earth-arrival': {
    world: 'earth', size: 0.5, at: [0.02, 0.3], phase: -76, elevation: 14,
    portrait: { size: 0.72, at: [0.2, 0.2] },
  },
  'earth-detail': {
    world: 'earth', size: 2.6, at: [0.18, -2.52], phase: -68, elevation: 34, roll: -5,
    portrait: { size: 3.4, at: [0.3, -1.95], dim: 0.35 },
  },
  'mars-arrival': {
    world: 'mars', size: 1.3, at: [0.55, -0.22], phase: 62, elevation: 10,
    portrait: { size: 1, at: [0.46, 0.12], phase: 74 },
  },
  'mars-detail': {
    world: 'mars', size: 0.36, at: [0.3, 0.46], phase: 78, elevation: 16,
    portrait: { size: 0.5, at: [0.62, 0.66], dim: 0.4 },
  },
  'jupiter-arrival': {
    world: 'jupiter', size: 2.3, at: [0.2, 2.3], phase: -28, elevation: 3, roll: 5,
    portrait: { size: 3, at: [0.2, 1.6] },
  },
  'jupiter-detail': {
    world: 'jupiter', size: 1.5, at: [-1.1, 0], phase: -58, elevation: -16,
    portrait: { size: 2.2, at: [-1.1, 0.5], dim: 0.66 },
  },
  'saturn-arrival': {
    world: 'saturn', size: 0.52, at: [0.3, -0.1], phase: 46, elevation: 12, roll: 30,
    portrait: { size: 0.56, at: [0.05, 0.26], roll: 24 },
  },
  'saturn-detail': {
    world: 'saturn', size: 1.5, at: [0.98, 0.42], phase: -52, elevation: -10, roll: -16,
    portrait: { size: 1.2, at: [0.8, 0.72], dim: 0.5 },
  },
  'uranus-arrival': {
    world: 'uranus', size: 0.78, at: [-0.46, -0.1], phase: -62, elevation: 12, field: 0.35,
    portrait: { size: 0.78, at: [0.1, 0.18] },
  },
  'uranus-detail': {
    world: 'uranus', size: 0.5, at: [0.48, 0.02], phase: -46, elevation: 18, field: 1,
    portrait: { size: 0.5, at: [0, 0.56], dim: 0.3 },
  },
  'neptune-arrival': {
    world: 'neptune', size: 1.24, at: [0.62, -0.36], phase: 60, elevation: -8,
    portrait: { size: 1, at: [0.42, 0.14] },
  },
  'neptune-farewell': {
    world: 'neptune', size: 0.42, at: [-0.42, 0.28], phase: 164, elevation: 7,
    portrait: { size: 0.36, at: [0.3, 0.5], phase: 174, elevation: 3 },
  },
  'neptune-footer': {
    world: 'neptune', size: 0.16, at: [0.62, 0.62], phase: 150, elevation: 16,
    portrait: { size: 0.1, at: [0.74, 0.76] },
  },
} satisfies Record<string, Shot>

export type ShotId = keyof typeof SHOTS

export type ResolvedShot = Required<Framing> & { id: ShotId; world: WorldId; field: number }

export function resolveShot(id: ShotId, tall: boolean): ResolvedShot {
  const { portrait, ...wide }: Shot = SHOTS[id]
  return { id, dim: 0, roll: 0, field: 0, ...wide, ...(tall ? portrait : {}) }
}
