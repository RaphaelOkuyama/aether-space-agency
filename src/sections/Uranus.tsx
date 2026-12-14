import { Panel, WorldSection } from '../components/WorldSection.tsx'

const QUESTIONS = [
  ['Why does its magnetic field miss the centre?', 'The lines around the planet are its field: tilted 59 degrees and shifted by a third of the radius. Our Compass orbiter measures how it tumbles.'],
  ['What is the ice inside made of?', 'We squeeze water in the lab until it turns black, hot and solid, and conducts electricity like a metal.'],
  ['What knocked it over?', 'Uranus rolls around the Sun on its side. We replay the collision millions of times to find one that fits.'],
] as const

export function Uranus({ active }: { active: boolean }) {
  return (
    <WorldSection
      id="uranus"
      active={active}
      statement="We came with answers. They did not fit."
      lead="One spacecraft flew past in 1986 and left more questions than data. This division works on the ones nobody can phrase yet."
    >
      <Panel shot="uranus-detail" className="uranus-detail">
        <dl className="questions">
          {QUESTIONS.map(([question, text]) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </WorldSection>
  )
}
