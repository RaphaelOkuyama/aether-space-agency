import { Panel } from '../components/WorldSection.tsx'

export function Sun({ active }: { active: boolean }) {
  return (
    <section id="sun" className="world world-sun" data-active={active} aria-labelledby="sun-title">
      <Panel shot="sun-arrival" className="hero">
        <h1 id="sun-title" tabIndex={-1}>
          <span className="name">AETHER</span> <span className="division">Space Agency</span>
        </h1>
        <div className="intro">
          <p className="statement">Beyond the Known. Into the Infinite.</p>
          <p className="lead">
            We build the ships, instruments and habitats that carry people through the Solar System. Travel our route, from
            the Sun to Neptune.
          </p>
          <a className="button button-launch" href="#mercury">
            Begin Your Journey
            <span className="trajectory" aria-hidden="true" />
          </a>
        </div>
        <a className="scroll-cue" href="#mercury">
          <span className="photon" aria-hidden="true" />
          Scroll to depart
        </a>
      </Panel>
    </section>
  )
}
