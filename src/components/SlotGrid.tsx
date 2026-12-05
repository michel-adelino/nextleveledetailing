import { useEffect, useState } from 'react'
import { evaluateSlots, formatDay, formatTime, statusLabel } from '../lib/slots'
import type { SlotStatus } from '../lib/slots'
import { useStore } from '../state/store'

const QUIET: SlotStatus[] = ['open', 'selected']

export function SlotGrid({
  selectedId,
  blocksEvening,
  ignoreBookingId,
  onPick,
}: {
  selectedId?: string | null
  blocksEvening: boolean
  ignoreBookingId?: string
  onPick: (slotId: string) => void
}) {
  const { bookings, holds, sessionId } = useStore()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  const slots = evaluateSlots({
    now,
    bookings,
    holds,
    sessionId,
    blocksEvening,
    ignoreBookingId,
    selectedId,
  })
  const dates = [...new Set(slots.map((slot) => slot.date))]

  return (
    <ol className="days">
      {dates.map((date) => (
        <li key={date} className="day">
          <p className="day-label">{formatDay(date)}</p>
          <div className="windows">
            {slots
              .filter((slot) => slot.date === date)
              .map((slot) => {
                const selectable = QUIET.includes(slot.status)
                return (
                  <button
                    key={slot.id}
                    type="button"
                    className={slot.status === 'selected' ? 'slot is-on' : 'slot'}
                    disabled={!selectable}
                    aria-pressed={slot.status === 'selected'}
                    aria-label={`${formatDay(date)} ${formatTime(slot.time)} ${statusLabel(slot.status)}`}
                    onClick={() => onPick(slot.id)}
                  >
                    <span className="money">{formatTime(slot.time)}</span>
                    {slot.status !== 'open' && slot.status !== 'selected' && <small>{statusLabel(slot.status)}</small>}
                    {slot.status === 'selected' && <small>Your hold</small>}
                  </button>
                )
              })}
          </div>
        </li>
      ))}
    </ol>
  )
}
