import { Panel, WorldSection } from '../components/WorldSection.tsx'

const HISTORY = [
  ['2041', 'Fourteen scientists found AETHER in a fish warehouse in Reykjavík.'],
  ['2053', 'Our first observatory reaches the Sun and listens for storms.'],
  ['2066', 'Twelve people spend a full Martian year on Mars. All twelve come home.'],
  ['2074', 'Long Reach leaves for Europa with no plan to return.'],
  ['2087', 'Today, 9,000 of us work across seven worlds.'],
] as const

export function Earth({ active }: { active: boolean }) {
  return (
    <WorldSection
      id="earth"
      active={active}
      statement="Everyone we have ever sent left from here."
      lead="Every language, every song, every person you have loved. We do not explore to replace this place. We explore so that it is never the only one."
    >
      <Panel shot="earth-detail" className="earth-detail">
        <ol className="history">
          {HISTORY.map(([year, text]) => (
            <li key={year}>
              <time dateTime={year}>{year}</time>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <p className="promise">We share what we learn, we leave other worlds as we found them, and we bring our people back.</p>
      </Panel>
    </WorldSection>
  )
}
