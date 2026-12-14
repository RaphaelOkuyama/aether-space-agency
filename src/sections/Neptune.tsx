import { Panel, WorldSection } from '../components/WorldSection.tsx'

export function Neptune({ active, onJoin }: { active: boolean; onJoin: () => void }) {
  return (
    <WorldSection
      id="neptune"
      active={active}
      statement="Light gets here in four hours. We took forty-six years."
      lead="This is the last planet on the map, and the first place where the Sun is just another star."
    >
      <Panel shot="neptune-farewell" className="neptune-farewell">
        <div>
          <h3>That bright point is the Sun. Everyone who ever lived, lived beside it.</h3>
          <p className="lead">The next name on this route has not been written. Someone reading this will be there when it is.</p>
          <button type="button" className="button button-launch" onClick={onJoin}>
            Join the Next Frontier
            <span className="trajectory" aria-hidden="true" />
          </button>
        </div>
      </Panel>
    </WorldSection>
  )
}
