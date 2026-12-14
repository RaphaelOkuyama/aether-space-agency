/** Scroll range over which the camera holds one shot. */
export interface Stop {
  start: number
  end: number
}

export interface Position {
  from: number
  to: number
  /** 0 at `from`, 1 at `to`. Always 0 while holding. */
  t: number
}

/** Short panels hold around their centre; panels taller than the viewport hold for their full length. */
export function stopFor(top: number, height: number, viewport: number): Stop {
  if (height > viewport * 1.12) return { start: top, end: top + height - viewport }
  const centre = top + (height - viewport) / 2
  return { start: centre - viewport * 0.06, end: centre + viewport * 0.06 }
}

export function locate(stops: readonly Stop[], y: number): Position {
  for (let i = 0; i < stops.length; i++) {
    if (y <= stops[i].end) {
      if (i === 0 || y >= stops[i].start) return { from: i, to: i, t: 0 }
      const gapStart = stops[i - 1].end
      return { from: i - 1, to: i, t: (y - gapStart) / (stops[i].start - gapStart) }
    }
  }
  const last = Math.max(0, stops.length - 1)
  return { from: last, to: last, t: 0 }
}

/** Long coast, quick departure and arrival: planets appear small, then fill the frame. */
export function cruise(t: number): number {
  const a = t ** 3
  return a / (a + (1 - t) ** 3)
}

export const smooth = (t: number) => t * t * (3 - 2 * t)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
