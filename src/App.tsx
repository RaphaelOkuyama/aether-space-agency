import { useCallback, useRef, useState, type CSSProperties } from 'react'
import { Footer } from './components/Footer.tsx'
import { JoinDialog } from './components/JoinDialog.tsx'
import { JourneyBar, type JourneyBarHandle } from './components/JourneyBar.tsx'
import { RouteMenu } from './components/RouteMenu.tsx'
import { SiteHeader } from './components/SiteHeader.tsx'
import { Stage } from './components/Stage.tsx'
import { WORLDS, worldIndex, type WorldId } from './data/worlds.ts'
import type { Telemetry } from './journey/chart.ts'
import { useRenderMode } from './journey/useRenderMode.ts'
import { useSmoothScroll } from './journey/useSmoothScroll.ts'
import { Earth } from './sections/Earth.tsx'
import { Jupiter } from './sections/Jupiter.tsx'
import { Mars } from './sections/Mars.tsx'
import { Mercury } from './sections/Mercury.tsx'
import { Neptune } from './sections/Neptune.tsx'
import { Saturn } from './sections/Saturn.tsx'
import { Sun } from './sections/Sun.tsx'
import { Uranus } from './sections/Uranus.tsx'
import { Venus } from './sections/Venus.tsx'

export function App() {
  const { mode, calm, setMode } = useRenderMode()
  const [world, setWorld] = useState<WorldId>('sun')
  const [radar, setRadar] = useState(false)
  const page = useRef<HTMLElement>(null)
  const bar = useRef<JourneyBarHandle>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const join = useRef<HTMLDialogElement>(null)
  useSmoothScroll(calm)

  // Runs every frame. React only hears about it when the world changes.
  const onFrame = useCallback((telemetry: Telemetry) => {
    bar.current?.update(telemetry)
    setWorld(telemetry.world)
  }, [])
  const openMenu = useCallback(() => menu.current?.showModal(), [])
  const openJoin = useCallback(() => join.current?.showModal(), [])
  const fallBack = useCallback(() => setMode('still'), [setMode])

  return (
    <div className="app" data-mode={mode} style={{ '--accent': WORLDS[worldIndex(world)].accent } as CSSProperties}>
      <a className="skip-link" href="#mercury">Skip to the first planet</a>
      <Stage key={`${mode}-${calm}`} mode={mode} calm={calm} radar={radar} page={page} onFrame={onFrame} onStruggle={fallBack} />
      <SiteHeader onMenu={openMenu} onJoin={openJoin} />
      <main ref={page}>
        <Sun active={world === 'sun'} />
        <Mercury active={world === 'mercury'} />
        <Venus active={world === 'venus'} radar={radar} onRadar={setRadar} />
        <Earth active={world === 'earth'} />
        <Mars active={world === 'mars'} />
        <Jupiter active={world === 'jupiter'} />
        <Saturn active={world === 'saturn'} />
        <Uranus active={world === 'uranus'} />
        <Neptune active={world === 'neptune'} onJoin={openJoin} />
        <Footer mode={mode} onMode={setMode} />
      </main>
      <JourneyBar ref={bar} world={world} onMenu={openMenu} />
      <RouteMenu ref={menu} world={world} />
      <JoinDialog ref={join} />
    </div>
  )
}
