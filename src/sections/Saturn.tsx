import { Panel, WorldSection } from '../components/WorldSection.tsx'

const EXPERIMENTS = [
  ['Artificial intelligence', 'Iris flies the ship when a reply from Earth takes 80 minutes each way. It explains every decision, and any crew member can overrule it.'],
  ['Robotics', 'Shepherds are fist-sized robots that travel inside the rings in flocks of a thousand. Losing a few is part of the plan.'],
  ['Autonomous systems', 'Foundry is a shipyard with no staff. It catches ring ice, splits it into fuel and repairs its own tools.'],
  ['Next generation', 'Gossamer is a sail one square kilometre wide and thinner than a soap film. It will leave the Solar System on light alone.'],
] as const

export function Saturn({ active }: { active: boolean }) {
  return (
    <WorldSection
      id="saturn"
      active={active}
      statement="Ideas go into orbit here before they work."
      lead="Billions of pieces of ice, none steering, all in step. The rings are the best engineering lesson we have found."
    >
      <Panel shot="saturn-detail" className="saturn-detail">
        <div className="experiments">
          {EXPERIMENTS.map(([title, text], index) => (
            <details key={title} name="experiments" open={index === 0}>
              <summary>{title}</summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </Panel>
    </WorldSection>
  )
}
