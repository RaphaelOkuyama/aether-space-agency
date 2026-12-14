import type { CSSProperties, Ref } from 'react'
import { WORLDS, type WorldId } from '../data/worlds.ts'
import { Dialog } from './Dialog.tsx'

export function RouteMenu({ ref, world }: { ref: Ref<HTMLDialogElement>; world: WorldId }) {
  return (
    <Dialog ref={ref} label="Route" className="route-menu">
      <nav aria-label="All destinations">
        <ol>
          {WORLDS.map(({ id, name, division, stretch, accent }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={id === world ? 'location' : undefined} style={{ '--stretch': `${stretch}%`, '--tone': accent } as CSSProperties}>
                <span className="route-name">{name}</span>
                <span className="route-division">{division}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </Dialog>
  )
}
