import type { CSSProperties } from 'react'
import { Panel, WorldSection } from '../components/WorldSection.tsx'

const FIRST = 2070
const LAST = 2130
const NOW = 2087

const MISSIONS = [
  { name: 'Long Reach', start: 2074, end: 2096, text: 'Orbits Europa and drills for the ocean under its ice.' },
  { name: 'Meridian', start: 2079, end: 2091, text: 'Flies over Jupiter’s poles to map the storms beneath the clouds.' },
  { name: 'Lantern', start: 2083, end: 2112, text: 'A chain of relays that steers by pulsars, so probes can navigate without Earth.' },
  { name: 'Farhaven', start: 2090, end: 2130, text: 'Crosses the edge of the Sun’s influence. Its last report will reach our grandchildren.' },
] as const

const percent = (year: number) => `${((year - FIRST) / (LAST - FIRST)) * 100}%`

export function Jupiter({ active }: { active: boolean }) {
  return (
    <WorldSection
      id="jupiter"
      active={active}
      statement="Past the belt, missions outlive careers."
      lead="Out here a single question can take thirty years to answer. We design probes that keep working after the people who built them retire."
    >
      <Panel shot="jupiter-detail" className="jupiter-detail">
        <div className="missions" style={{ '--now': percent(NOW) } as CSSProperties}>
          <ul>
            {MISSIONS.map(({ name, start, end, text }) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{text}</p>
                <div className="span" style={{ '--from': percent(start), '--to': percent(end) } as CSSProperties}>
                  <span className="span-years">{start} to {end}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="axis" aria-hidden="true">
            <span>{FIRST}</span>
            <span className="axis-now">Today</span>
            <span>{LAST}</span>
          </p>
        </div>
      </Panel>
    </WorldSection>
  )
}
