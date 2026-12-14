import { weekHours } from '../../lib/scheduling'
import type { Rig } from '../../types'
import { HoursFields } from './HoursFields'

export function RigsPanel({ rigs, onChange }: { rigs: Rig[]; onChange: (next: Rig[]) => void }) {
  function patch(id: string, recipe: (rig: Rig) => Rig) {
    onChange(rigs.map((rig) => (rig.id === id ? recipe(rig) : rig)))
  }

  return (
    <section className="studio-block">
      <h2>Rigs and vans</h2>
      <p className="fine">An active rig can take jobs the others cannot. Edits update booking immediately.</p>
      {rigs.map((rig) => (
        <fieldset className="stack" key={rig.id}>
          <legend>{rig.name}</legend>
          <label className="field">
            <span>Name</span>
            <input value={rig.name} onChange={(event) => patch(rig.id, (item) => ({ ...item, name: event.target.value }))} />
          </label>
          <label className="field">
            <span>Technician</span>
            <input
              value={rig.technicianName}
              onChange={(event) => patch(rig.id, (item) => ({ ...item, technicianName: event.target.value }))}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={rig.active}
              onChange={(event) => patch(rig.id, (item) => ({ ...item, active: event.target.checked }))}
            />
            <span>Active</span>
          </label>
          <HoursFields
            hours={rig.workingHours}
            onChange={(workingHours) => patch(rig.id, (item) => ({ ...item, workingHours }))}
          />
          {rig.googleCalendarConnected ? (
            <p className="fine">Connected. Demo: simulated. Busy blocks on this rig still block start times.</p>
          ) : (
            <button
              type="button"
              className="btn btn-line"
              onClick={() => patch(rig.id, (item) => ({ ...item, googleCalendarConnected: true }))}
            >
              Connect Google Calendar
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        className="btn btn-line"
        onClick={() =>
          onChange([
            ...rigs,
            {
              id: crypto.randomUUID(),
              name: `Rig ${rigs.length + 1}`,
              technicianName: '',
              active: true,
              color: '#D4AF37',
              workingHours: weekHours(),
              googleCalendarConnected: false,
              mockBusyBlocks: [],
            },
          ])
        }
      >
        Add rig
      </button>
    </section>
  )
}
