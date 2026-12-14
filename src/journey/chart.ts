import { resolveShot, type ResolvedShot, type ShotId } from '../data/shots.ts'
import { WORLDS, worldIndex, type WorldId } from '../data/worlds.ts'
import { cruise, locate, mix, smooth, stopFor, type Stop } from './timeline.ts'

export interface Chart {
  shots: ResolvedShot[]
  stops: Stop[]
}

export interface Telemetry {
  from: ResolvedShot
  to: ResolvedShot
  /** Eased progress for framing, and for position along the flight path. */
  framing: number
  flight: number
  world: WorldId
  /** 0 at the Sun, 8 at Neptune, fractional while travelling. */
  leg: number
  au: number
  travelling: boolean
  dim: number
}

/** Reads the scroll range of every `data-shot` panel in the page. */
export function chartPage(root: HTMLElement): Chart {
  const viewport = window.innerHeight
  const tall = window.innerWidth / viewport < 0.86
  const panels = [...root.querySelectorAll<HTMLElement>('[data-shot]')]
  return {
    shots: panels.map((panel) => resolveShot(panel.dataset.shot as ShotId, tall)),
    stops: panels.map((panel) => {
      const { top, height } = panel.getBoundingClientRect()
      return stopFor(top + window.scrollY, height, viewport)
    }),
  }
}

/** `calm` cuts between shots instead of travelling. */
export function read({ shots, stops }: Chart, scroll: number, calm: boolean): Telemetry {
  const { from, to, t } = locate(stops, scroll)
  const a = shots[from]
  const b = shots[to]
  const local = a.world === b.world
  const framing = calm ? Math.round(t) : smooth(t)
  const flight = calm || local ? framing : cruise(t)
  const ia = worldIndex(a.world)
  const ib = worldIndex(b.world)
  return {
    from: a,
    to: b,
    framing,
    flight,
    world: framing < 0.5 ? a.world : b.world,
    leg: mix(ia, ib, flight),
    au: mix(WORLDS[ia].au, WORLDS[ib].au, flight),
    travelling: !local && t > 0.12 && t < 0.88,
    dim: mix(a.dim, b.dim, framing),
  }
}

/** How long sunlight needs to cover a distance. */
export function lightTime(au: number): string {
  const seconds = Math.round(au * 499.005)
  const minutes = Math.floor(seconds / 60)
  if (seconds < 60) return `${seconds} s`
  if (minutes < 60) return `${minutes} min ${String(seconds % 60).padStart(2, '0')} s`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}
