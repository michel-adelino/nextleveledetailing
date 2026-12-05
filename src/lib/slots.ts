import type { Booking, Hold } from '../types'

export const WINDOWS = ['08:00', '13:00', '17:00'] as const

export type SlotStatus =
  | 'open'
  | 'past'
  | 'booked'
  | 'held'
  | 'buffer'
  | 'cutoff'
  | 'selected'

export type SlotView = {
  id: string
  date: string
  time: string
  status: SlotStatus
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function dateKeys(count = 14, now = Date.now()): string[] {
  const start = new Date(now)
  start.setHours(12, 0, 0, 0)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return toDateKey(date)
  })
}

export function tomorrowKey(now = Date.now()): string {
  return dateKeys(2, now)[1]
}

export function slotId(date: string, time: string): string {
  return `${date}|${time}`
}

export function splitSlot(id: string): { date: string; time: string } {
  const [date, time] = id.split('|')
  return { date: date ?? '', time: time ?? '' }
}

export function bufferSlotId(id: string): string | null {
  const { date, time } = splitSlot(id)
  const index = WINDOWS.indexOf(time as (typeof WINDOWS)[number])
  if (!date || index < 0) return null
  if (index < WINDOWS.length - 1) return slotId(date, WINDOWS[index + 1])
  const next = new Date(`${date}T12:00:00`)
  next.setDate(next.getDate() + 1)
  return slotId(toDateKey(next), WINDOWS[0])
}

export function isPastSlot(date: string, time: string, now: number): boolean {
  return new Date(`${date}T${time}:00`).getTime() <= now
}

export function formatDay(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${date}T12:00:00`))
}

export function formatTime(time: string): string {
  const [hour, minute] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hour || 0, minute || 0, 0, 0)
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatSlot(id: string): string {
  const { date, time } = splitSlot(id)
  if (!date || !time) return ''
  return `${formatDay(date)} · ${formatTime(time)}`
}

const STATUS_LABEL: Record<SlotStatus, string> = {
  open: 'Open',
  past: 'Passed',
  booked: 'Booked',
  held: 'Held',
  buffer: 'Buffer',
  cutoff: 'Cutoff',
  selected: 'Held for you',
}

export function statusLabel(status: SlotStatus): string {
  return STATUS_LABEL[status]
}

export function evaluateSlots(input: {
  now: number
  bookings: Pick<Booking, 'id' | 'slotId'>[]
  holds: Hold[]
  sessionId: string
  blocksEvening: boolean
  ignoreBookingId?: string
  selectedId?: string | null
}): SlotView[] {
  const bookings = input.bookings.filter((booking) => booking.id !== input.ignoreBookingId)
  const booked = new Set(bookings.map((booking) => booking.slotId))
  const buffers = new Set(
    bookings
      .map((booking) => bufferSlotId(booking.slotId))
      .filter((id): id is string => Boolean(id)),
  )

  return dateKeys(14, input.now).flatMap((date) =>
    WINDOWS.map((time) => {
      const id = slotId(date, time)
      const otherHold = input.holds.some(
        (hold) =>
          hold.slotId === id &&
          hold.sessionId !== input.sessionId &&
          hold.expiresAt > input.now,
      )
      const ownHold = input.holds.some(
        (hold) =>
          hold.slotId === id &&
          hold.sessionId === input.sessionId &&
          hold.expiresAt > input.now,
      )
      let status: SlotStatus = 'open'
      if (isPastSlot(date, time, input.now)) status = 'past'
      else if (booked.has(id)) status = 'booked'
      else if (otherHold) status = 'held'
      else if (buffers.has(id)) status = 'buffer'
      else if (time === '17:00' && input.blocksEvening) status = 'cutoff'
      else if (ownHold || input.selectedId === id) status = 'selected'
      return { id, date, time, status }
    }),
  )
}
