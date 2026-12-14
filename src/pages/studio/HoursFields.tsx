import { WEEKDAY_LABEL, WEEKDAYS } from '../../lib/scheduling'
import type { DayHours, Weekday } from '../../types'

export function HoursFields({
  hours,
  onChange,
}: {
  hours: Record<Weekday, DayHours>
  onChange: (next: Record<Weekday, DayHours>) => void
}) {
  return (
    <div className="stack">
      {WEEKDAYS.map((day) => {
        const value = hours[day]
        const off = !value || value === 'off'
        return (
          <div className="hours-row" key={day}>
            <label className="check">
              <input
                type="checkbox"
                checked={!off}
                onChange={(event) =>
                  onChange({
                    ...hours,
                    [day]: event.target.checked ? { start: '08:00', end: '19:00' } : 'off',
                  })
                }
              />
              <span>{WEEKDAY_LABEL[day]}</span>
            </label>
            {!off && (
              <>
                <label className="field">
                  <span>Start</span>
                  <input
                    type="time"
                    value={value.start}
                    onChange={(event) => onChange({ ...hours, [day]: { ...value, start: event.target.value } })}
                  />
                </label>
                <label className="field">
                  <span>End</span>
                  <input
                    type="time"
                    value={value.end}
                    onChange={(event) => onChange({ ...hours, [day]: { ...value, end: event.target.value } })}
                  />
                </label>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
