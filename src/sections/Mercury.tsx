import { Panel, WorldSection } from '../components/WorldSection.tsx'

export function Mercury({ active }: { active: boolean }) {
  return (
    <WorldSection
      id="mercury"
      active={active}
      statement="If it survives here, it will fly anywhere."
      lead="Mercury is our proving ground. Every engine, hull and seal we make spends a season on its surface before it carries a crew."
    >
      <Panel shot="mercury-detail" className="mercury-detail">
        <div className="extreme extreme-cold">
          <h3><span>−180 °C</span> on the night side</h3>
          <p>Our copper and nickel joints stay flexible in the cold, so a lander that sleeps through an 88-day night can still unfold in the morning.</p>
        </div>
        <div className="extreme extreme-hot">
          <h3><span>430 °C</span> on the day side</h3>
          <p>Helion tile, a hafnium carbide weave, holds its shape in sunlight seven times stronger than Earth’s. Lead would run like water beside it.</p>
        </div>
        <div className="extreme-bridge">
          <h3>Kestrel ion drive</h3>
          <p>It pushes with the weight of a few coins and does not stop for eleven years. That is how we leave.</p>
        </div>
      </Panel>
    </WorldSection>
  )
}
