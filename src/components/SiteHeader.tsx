import { Brand } from './Brand.tsx'

const LINKS = [
  ['#earth', 'Mission'],
  ['#mercury', 'Engineering'],
  ['#venus', 'Research'],
  ['#mars', 'Colonization'],
  ['#jupiter', 'Exploration'],
] as const

interface Props {
  onMenu: () => void
  onJoin: () => void
}

export function SiteHeader({ onMenu, onJoin }: Props) {
  return (
    <header className="site-header">
      <a href="#sun" aria-label="AETHER Space Agency, back to the Sun">
        <Brand />
      </a>
      <nav aria-label="Divisions">
        {LINKS.map(([href, label]) => (
          <a key={href} className="text-link" href={href}>{label}</a>
        ))}
      </nav>
      <div className="site-header-actions">
        <button type="button" className="text-link join-link" onClick={onJoin}>Join the crew</button>
        <button type="button" className="menu-button" onClick={onMenu} aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M3 8h18M9 16h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Menu
        </button>
      </div>
    </header>
  )
}
