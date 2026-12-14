import { useState, type Ref, type SubmitEvent } from 'react'
import { WORLDS, worldIndex, type World, type WorldId } from '../data/worlds.ts'
import { lightTime } from '../journey/chart.ts'
import { Dialog } from './Dialog.tsx'

interface Pass {
  name: string
  destination: World
}

/** Issues a boarding pass in the browser. There is no backend and nothing is sent. */
export function JoinDialog({ ref }: { ref: Ref<HTMLDialogElement> }) {
  const [pass, setPass] = useState<Pass | null>(null)

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('name')).trim()
    if (!name) return
    setPass({ name, destination: WORLDS[worldIndex(data.get('destination') as WorldId)] })
  }

  return (
    <Dialog ref={ref} label="Join the Next Frontier" className="join" onClose={() => setPass(null)}>
      {pass ? (
        <div className="pass" style={{ '--accent': pass.destination.accent } as React.CSSProperties} role="status">
          <p className="pass-name">{pass.name}</p>
          <p className="pass-route">Earth to {pass.destination.name}</p>
          <dl>
            <div><dt>Division</dt><dd>{pass.destination.division}</dd></div>
            <div><dt>From the Sun</dt><dd>{pass.destination.au.toFixed(2)} AU</dd></div>
            <div><dt>Sunlight takes</dt><dd>{lightTime(pass.destination.au)}</dd></div>
          </dl>
          <p className="fine">Your pass stays in this browser. AETHER is fictional, so nothing was sent.</p>
          <button type="button" className="button" onClick={() => setPass(null)}>Change destination</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <h2>Where would you go first?</h2>
          <label>
            Name
            <input name="name" required maxLength={32} autoComplete="off" />
          </label>
          <label>
            Destination
            <select name="destination" defaultValue="neptune">
              {WORLDS.filter(({ id }) => id !== 'sun' && id !== 'earth').map(({ id, name, division }) => (
                <option key={id} value={id}>{name}, {division}</option>
              ))}
            </select>
          </label>
          <button className="button">Get my boarding pass</button>
        </form>
      )}
    </Dialog>
  )
}
