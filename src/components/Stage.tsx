import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import type { ShotId } from '../data/shots.ts'
import { chartPage, read, type Chart, type Telemetry } from '../journey/chart.ts'
import type { RenderMode } from '../journey/useRenderMode.ts'
import type { Voyage } from '../scene/Voyage.ts'

interface Props {
  mode: RenderMode
  calm: boolean
  radar: boolean
  page: RefObject<HTMLElement | null>
  onFrame: (telemetry: Telemetry) => void
  onStruggle: () => void
}

/** The fixed backdrop: a live WebGL scene, or pre-rendered frames of the same shots. */
export function Stage({ mode, calm, radar, page, onFrame, onStruggle }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const voyage = useRef<Voyage | null>(null)
  const [lit, setLit] = useState(false)
  const [still, setStill] = useState<ShotId>('sun-arrival')

  const report = useEffectEvent((telemetry: Telemetry) => {
    if (scrim.current) scrim.current.style.opacity = String(telemetry.dim)
    onFrame(telemetry)
  })
  const struggle = useEffectEvent(onStruggle)

  useEffect(() => {
    const root = page.current
    if (!root) return
    let chart: Chart = chartPage(root)
    let cancelled = false
    let live: Voyage | null = null

    const readStill = () => {
      const telemetry = read(chart, window.scrollY, true)
      setStill((telemetry.framing < 0.5 ? telemetry.from : telemetry.to).id)
      report(telemetry)
    }
    const measure = () => {
      chart = chartPage(root)
      if (mode === 'still') readStill()
      else live?.layout(chart)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    window.addEventListener('resize', measure)

    if (mode === 'still') {
      window.addEventListener('scroll', readStill, { passive: true })
    } else {
      import('../scene/Voyage.ts')
        .then(({ Voyage }) => {
          if (cancelled || !canvas.current) return
          live = new Voyage(canvas.current, { calm, onFrame: report, onReady: () => setLit(true), onStruggle: struggle })
          live.layout(chart)
          voyage.current = live
        })
        // No usable GPU context, or the scene chunk failed to load.
        .catch(() => !cancelled && struggle())
    }
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView()

    return () => {
      cancelled = true
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', readStill)
      live?.dispose()
      voyage.current = null
    }
  }, [mode, calm, page])

  useEffect(() => voyage.current?.showRadar(radar), [radar])

  const shape = window.innerWidth / window.innerHeight < 0.86 ? 'tall' : 'wide'
  const frame = still === 'venus-detail' && radar ? 'venus-radar' : still
  return (
    <div className="stage" aria-hidden="true">
      {mode === 'live' ? (
        <canvas ref={canvas} data-lit={lit} />
      ) : (
        <img key={frame} src={`${import.meta.env.BASE_URL}stills/${frame}-${shape}.webp`} alt="" />
      )}
      <div ref={scrim} className="scrim" />
    </div>
  )
}
