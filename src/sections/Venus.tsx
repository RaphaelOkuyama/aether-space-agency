import { Panel, WorldSection } from '../components/WorldSection.tsx'

const STUDIES = [
  ['Atmospheric dynamics', 'Balloons ride the cloud tops, which circle the planet in four days while the ground takes 243.'],
  ['Planetary chemistry', 'We sample sulphuric acid rain that evaporates long before it lands.'],
  ['Climate change', 'Venus may once have had oceans. We trace the point where its greenhouse stopped being reversible.'],
  ['Alien environments', 'Landers work at 92 times Earth’s pressure. The current record is 19 hours.'],
] as const

interface Props {
  active: boolean
  radar: boolean
  onRadar: (on: boolean) => void
}

export function Venus({ active, radar, onRadar }: Props) {
  return (
    <WorldSection
      id="venus"
      active={active}
      statement="Almost Earth’s twin. Then the sky closed."
      lead="The same size as home, made of the same rock, and hot enough to glow. Our scientists study how a world gets that way."
    >
      <Panel shot="venus-detail" className="venus-detail">
        <div className="studies">
          <dl>
            {STUDIES.map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="radar-switch" role="switch" aria-checked={radar} onClick={() => onRadar(!radar)}>
            <span className="switch-track" aria-hidden="true" />
            See through the clouds
          </button>
        </div>
      </Panel>
    </WorldSection>
  )
}
