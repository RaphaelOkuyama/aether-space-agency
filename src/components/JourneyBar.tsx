import { useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react'
import { WORLDS, worldIndex, type WorldId } from '../data/worlds.ts'
import { lightTime, type Telemetry } from '../journey/chart.ts'

export interface JourneyBarHandle {
  update: (telemetry: Telemetry) => void
}

/** Marker size follows the planet's diameter, compressed so Mercury stays clickable. */
const markerSize = (diameter: number) => Math.min(19, 2.1 * (diameter / 1000) ** 0.4)

interface Props {
  ref: Ref<JourneyBarHandle>
  world: WorldId
  onMenu: () => void
}

/** Journey progress and interplanetary navigation in one line. */
export function JourneyBar({ ref, world, onMenu }: Props) {
  const root = useRef<HTMLElement>(null)
  const distance = useRef<HTMLSpanElement>(null)
  const light = useRef<HTMLSpanElement>(null)
  const index = worldIndex(world)
  const previous = WORLDS[index - 1]
  const next = WORLDS[index + 1]

  // Written straight to the DOM: these change on every frame of a flight.
  useImperativeHandle(ref, () => ({
    update({ leg, au, travelling }) {
      if (!root.current || !distance.current || !light.current) return
      root.current.style.setProperty('--progress', String(leg / 8))
      root.current.dataset.travelling = String(travelling)
      const text = `${au.toFixed(2)} AU`
      if (distance.current.textContent === text) return
      distance.current.textContent = text
      light.current.textContent = au < 0.005 ? 'Departure' : `Sunlight: ${lightTime(au)} old`
    },
  }), [])

  return (
    <nav ref={root} className="journey" aria-label="Interplanetary navigation">
      <p className="telemetry" aria-hidden="true">
        <span ref={distance} className="telemetry-distance">0.00 AU</span>
        <span ref={light} className="telemetry-light">Departure</span>
      </p>
      <ol>
        {WORLDS.map(({ id, name, accent, diameter }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === world ? 'location' : undefined} style={{ '--size': `${markerSize(diameter)}px`, '--tone': accent } as CSSProperties}>
              <span className={`marker marker-${id}`} />
              {name}
            </a>
          </li>
        ))}
      </ol>
      <div className="journey-compact">
        <StepLink world={previous} label="Previous" direction="M14 6l-6 6 6 6" />
        <button type="button" onClick={onMenu} aria-haspopup="dialog">
          {WORLDS[index].name}
          <span className="visually-hidden">, open the route</span>
        </button>
        <StepLink world={next} label="Next" direction="M10 6l6 6-6 6" />
      </div>
    </nav>
  )
}

function StepLink({ world, label, direction }: { world?: { id: WorldId; name: string }; label: string; direction: string }) {
  if (!world) return <span className="step" />
  return (
    <a className="step" href={`#${world.id}`} aria-label={`${label}: ${world.name}`}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d={direction} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  )
}
