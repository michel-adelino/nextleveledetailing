import type { SchedulingSettings } from '../../types'
import { HoursFields } from './HoursFields'

type NumberKey =
  | 'startTimeStepMinutes'
  | 'setupMinutes'
  | 'travelBufferMinutes'
  | 'bookingHorizonDays'
  | 'holdMinutes'
  | 'bnplGraceMinutes'

const FIELDS: { key: NumberKey; label: string; help: string; min: number; max?: number }[] = [
  { key: 'startTimeStepMinutes', label: 'Start-time step (minutes)', help: 'How often a new start time is offered.', min: 5 },
  { key: 'setupMinutes', label: 'Setup minutes', help: 'Added before the finish time on every visit.', min: 0 },
  { key: 'travelBufferMinutes', label: 'Travel buffer (minutes)', help: 'Blocked after each job so the next booking cannot overlap the drive.', min: 0 },
  { key: 'bookingHorizonDays', label: 'Booking horizon (days)', help: 'How many days ahead a guest can book.', min: 1, max: 90 },
  { key: 'holdMinutes', label: 'Hold (minutes)', help: 'How long a checkout hold lasts.', min: 1 },
  { key: 'bnplGraceMinutes', label: 'Pay-over-time grace (minutes)', help: 'Extra minutes while a pay-over-time screen is open.', min: 0 },
]

export function SchedulePanel({
  scheduling,
  onChange,
}: {
  scheduling: SchedulingSettings
  onChange: (next: SchedulingSettings) => void
}) {
  return (
    <section className="studio-block">
      <h2>Scheduling settings</h2>
      <p className="fine">These rules are what the booking grid uses. Changes apply to the next start time you open.</p>
      <h3 className="subhead">Operating hours</h3>
      <p className="fine">Start times are offered only inside these hours.</p>
      <HoursFields hours={scheduling.operatingHours} onChange={(operatingHours) => onChange({ ...scheduling, operatingHours })} />
      <label className="field">
        <span>Latest finish</span>
        <input
          type="time"
          value={scheduling.latestFinishTime}
          onChange={(event) => onChange({ ...scheduling, latestFinishTime: event.target.value })}
        />
        <span className="fine">The visit, including setup, must end by this time. The travel buffer can run after it.</span>
      </label>
      {FIELDS.map((field) => (
        <label className="field" key={field.key}>
          <span>{field.label}</span>
          <input
            className="nums"
            type="number"
            min={field.min}
            max={field.max}
            value={Number(scheduling[field.key])}
            onChange={(event) => onChange({ ...scheduling, [field.key]: Number(event.target.value) })}
          />
          <span className="fine">{field.help}</span>
        </label>
      ))}
    </section>
  )
}
