import { useEffect, useState } from 'react'
import { formatDay, formatTime, splitSlot } from '../lib/slots'
import { getAvailableStartTimes, horizonDates } from '../lib/scheduling'
import type { RuntimeItem } from '../lib/scheduling'
import { useStore } from '../state/store'
import type { VehicleSize } from '../types'

export function SlotGrid({
  selectedId,
  items,
  vehicle,
  ignoreBookingId,
  onPick,
}: {
  selectedId?: string | null
  items: RuntimeItem[]
  vehicle: VehicleSize
  ignoreBookingId?: string
  onPick: (slotId: string, rigId: string) => void
}) {
  const { bookings, rigs, scheduling, sessionId } = useStore()
  const [now, setNow] = useState(() => Date.now())
  const dates = horizonDates(now, scheduling.bookingHorizonDays)
  const [date, setDate] = useState(() => (selectedId ? splitSlot(selectedId).date : dates[0] || ''))

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!selectedId) return
    const next = splitSlot(selectedId).date
    if (next) setDate(next)
  }, [selectedId])

  const ignore = [
    ...bookings
      .filter((booking) => booking.sessionId === sessionId && (booking.status === 'hold' || booking.status === 'payment_pending'))
      .map((booking) => booking.id),
    ...(ignoreBookingId ? [ignoreBookingId] : []),
  ]
  const options = date
    ? getAvailableStartTimes(date, items, vehicle, {
        now,
        settings: scheduling,
        rigs,
        bookings,
        ignoreBookingIds: ignore,
      })
    : []

  return (
    <div className="slot-board">
      <div className="day-scroller" role="group" aria-label="Days">
        {dates.map((day) => (
          <button
            key={day}
            type="button"
            className={day === date ? 'chip is-on' : 'chip'}
            aria-pressed={day === date}
            onClick={() => setDate(day)}
          >
            {formatDay(day)}
          </button>
        ))}
      </div>
      <div className="windows" role="group" aria-label={`Start times for ${date ? formatDay(date) : 'the day'}`}>
        {options.length === 0 && <p className="fine">No start times this day. Try the next open day.</p>}
        {options.map((option) => {
          const selected = option.id === selectedId
          return (
            <button
              key={option.id}
              type="button"
              className={selected ? 'slot is-on' : 'slot'}
              aria-pressed={selected}
              aria-label={`${formatDay(option.date)} ${formatTime(option.time)}`}
              onClick={() => onPick(option.id, option.rigId)}
            >
              <span className="nums">{formatTime(option.time)}</span>
              {selected && <small>Selected</small>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
