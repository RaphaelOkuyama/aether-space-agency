import { useState } from 'react'
import { HabitatDrawing } from '../components/HabitatDrawing.tsx'
import { Panel, WorldSection } from '../components/WorldSection.tsx'

const PARTS = [
  { id: 'shield', name: 'Regolith shield', text: 'Three metres of Martian soil, piled by robots before the crew arrives, stop radiation and hold in heat.' },
  { id: 'living', name: 'Living vault', text: 'Printed basalt arches with rooms for twenty-four. Every bunk has a lamp that keeps Earth’s daylight hours.' },
  { id: 'greenhouse', name: 'Greenhouse', text: 'Potatoes, beans and dwarf wheat grow under red and blue light. Half of each meal comes from here.' },
  { id: 'water', name: 'Ice well', text: 'A heated drill melts buried ice. The base recycles 96 percent of its water and the well replaces the rest.' },
  { id: 'power', name: 'Power plant', text: 'A small fission reactor keeps running through dust storms that can hide the Sun for weeks.' },
] as const

export type HabitatPart = (typeof PARTS)[number]['id']

export function Mars({ active }: { active: boolean }) {
  const [part, setPart] = useState<HabitatPart>('living')
  return (
    <WorldSection
      id="mars"
      active={active}
      statement="A town that makes what it needs."
      lead="Supplies from Earth take seven months. So our settlements are built from local soil, drink local ice and grow their own dinner."
    >
      <Panel shot="mars-detail" className="mars-detail">
        <h3>Inside Ares Base</h3>
        <HabitatDrawing part={part} />
        <div className="habitat-parts" role="group" aria-label="Parts of the base">
          {PARTS.map(({ id, name, text }) => (
            <button key={id} type="button" aria-pressed={part === id} onClick={() => setPart(id)}>
              <span className="part-name">{name}</span>
              <span className="part-text">{text}</span>
            </button>
          ))}
        </div>
      </Panel>
    </WorldSection>
  )
}
