export const WORLD_IDS = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const
export type WorldId = (typeof WORLD_IDS)[number]

export interface World {
  id: WorldId
  name: string
  /** Agency division that lives at this stop. */
  division: string
  /** Mean distance from the Sun in astronomical units. */
  au: number
  /** Equatorial diameter in kilometres. */
  diameter: number
  accent: string
  /** Width axis of the display face. Wider type for wider planets. */
  stretch: number
}

export const WORLDS: readonly World[] = [
  { id: 'sun', name: 'Sun', division: 'Departure', au: 0, diameter: 1392700, accent: '#ffc45c', stretch: 150 },
  { id: 'mercury', name: 'Mercury', division: 'Engineering', au: 0.39, diameter: 4879, accent: '#dba27c', stretch: 50 },
  { id: 'venus', name: 'Venus', division: 'Research', au: 0.72, diameter: 12104, accent: '#f5b94a', stretch: 84 },
  { id: 'earth', name: 'Earth', division: 'Our Mission', au: 1, diameter: 12756, accent: '#8ecbff', stretch: 88 },
  { id: 'mars', name: 'Mars', division: 'Colonization', au: 1.52, diameter: 6792, accent: '#ff8a5c', stretch: 64 },
  { id: 'jupiter', name: 'Jupiter', division: 'Deep Space Exploration', au: 5.2, diameter: 142984, accent: '#f0bd8c', stretch: 150 },
  { id: 'saturn', name: 'Saturn', division: 'Innovation', au: 9.58, diameter: 120536, accent: '#ecd9a6', stretch: 140 },
  { id: 'uranus', name: 'Uranus', division: 'The Unknown', au: 19.2, diameter: 51118, accent: '#8fe9ea', stretch: 112 },
  { id: 'neptune', name: 'Neptune', division: 'The Final Frontier', au: 30.05, diameter: 49528, accent: '#9aa8ff', stretch: 110 },
]

export const worldIndex = (id: WorldId) => WORLD_IDS.indexOf(id)
