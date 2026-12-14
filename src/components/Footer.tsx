import { WORLDS } from '../data/worlds.ts'
import type { RenderMode } from '../journey/useRenderMode.ts'
import { Brand } from './Brand.tsx'
import { Panel } from './WorldSection.tsx'

const SOCIAL = [
  ['YouTube', 'https://www.youtube.com/'],
  ['Instagram', 'https://www.instagram.com/'],
  ['LinkedIn', 'https://www.linkedin.com/'],
  ['GitHub', 'https://github.com/'],
] as const

const AGENCY = [
  ['#earth', 'Our mission'],
  ['#venus', 'Research programme'],
  ['#jupiter', 'Mission register'],
  ['#saturn', 'Innovation lab'],
] as const

interface Props {
  mode: RenderMode
  onMode: (mode: RenderMode) => void
}

export function Footer({ mode, onMode }: Props) {
  return (
    <Panel shot="neptune-footer" className="footer-panel">
      <footer>
        <div className="footer-brand">
          <Brand />
          <p>Beyond the Known. Into the Infinite.</p>
        </div>
        <div className="footer-columns">
          <nav aria-label="Agency">
            <h3>Agency</h3>
            <ul>
              {AGENCY.map(([href, label]) => <li key={href}><a className="text-link" href={href}>{label}</a></li>)}
            </ul>
          </nav>
          <nav aria-label="Planets">
            <h3>Route</h3>
            <ul className="footer-route">
              {WORLDS.map(({ id, name }) => <li key={id}><a className="text-link" href={`#${id}`}>{name}</a></li>)}
            </ul>
          </nav>
          <div>
            <h3>Contact</h3>
            <address>
              Aether Field, Launch Quarter<br />
              Reykjavík, Iceland, Earth<br />
              <a className="text-link" href="mailto:hello@aether.example">hello@aether.example</a>
            </address>
          </div>
          <nav aria-label="Social media">
            <h3>Follow</h3>
            <ul>
              {SOCIAL.map(([label, href]) => <li key={label}><a className="text-link" href={href} target="_blank" rel="noreferrer">{label}</a></li>)}
            </ul>
          </nav>
        </div>
        <ScaleStrip />
        <div className="footer-legal">
          <p>© 2087 AETHER Space Agency. A fictional agency.</p>
          <button type="button" className="text-link" onClick={() => onMode(mode === 'live' ? 'still' : 'live')}>
            {mode === 'live' ? 'Use still images instead of 3D' : 'Turn on the 3D scene'}
          </button>
        </div>
      </footer>
    </Panel>
  )
}

/** Planet diameters at one true scale. The Sun would be wider than the page. */
function ScaleStrip() {
  return (
    <div className="scale-strip" role="img" aria-label="The eight planets drawn to the same scale">
      {WORLDS.slice(1).map(({ id, diameter, accent }) => (
        <span key={id} style={{ width: `calc(${diameter / 142984} * var(--jupiter))`, background: accent }} />
      ))}
    </div>
  )
}
