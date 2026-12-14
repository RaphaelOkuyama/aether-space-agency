import type { CSSProperties, ReactNode } from 'react'
import type { ShotId } from '../data/shots.ts'
import { WORLDS, worldIndex, type WorldId } from '../data/worlds.ts'

interface PanelProps {
  shot: ShotId
  className?: string
  children: ReactNode
}

/** A stretch of page the camera holds one shot for. */
export function Panel({ shot, className = '', children }: PanelProps) {
  return (
    <div className={`panel ${className}`} data-shot={shot}>
      {children}
    </div>
  )
}

interface Props {
  id: Exclude<WorldId, 'sun'>
  active: boolean
  statement: string
  lead: string
  children: ReactNode
}

/**
 * One stop on the journey. The name sits behind the canvas, so the planet passes in front of it,
 * and widens to match the planet's size on arrival.
 */
export function WorldSection({ id, active, statement, lead, children }: Props) {
  const { name, division, stretch } = WORLDS[worldIndex(id)]
  return (
    <section id={id} className={`world world-${id}`} data-active={active} aria-labelledby={`${id}-title`} style={{ '--stretch': `${stretch}%` } as CSSProperties}>
      <Panel shot={`${id}-arrival`} className="arrival">
        <h2 id={`${id}-title`} tabIndex={-1}>
          <span className="name">{name}</span> <span className="division">{division}</span>
        </h2>
        <div className="intro">
          <p className="statement">{statement}</p>
          <p className="lead">{lead}</p>
        </div>
      </Panel>
      {children}
    </section>
  )
}
