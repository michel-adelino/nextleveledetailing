import type { BookingStatus, DayHours, Prices, Rig, SchedulingSettings, VehicleSize, Weekday } from '../types'
import { slotId, toDateKey } from './slots'

/**
 * In production this availability check is enforced in Postgres with an
 * exclusion constraint (tstzrange per rig) plus a live Google Calendar
 * free/busy check, so double booking is impossible even under concurrent requests.
 */

export type RuntimeItem = { runtimeMinutes: Prices }

export type ScheduleBooking = {
  id: string
  rigId: string
  start: string
  end: string
  status: BookingStatus
  expiresAt?: number
}

export type ScheduleState = {
  now: number
  settings: SchedulingSettings
  rigs: Rig[]
  bookings: ScheduleBooking[]
  ignoreBookingIds?: string[]
}

export type StartOption = {
  id: string
  date: string
  time: string
  start: number
  end: number
  rigId: string
}

export const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  sun: 'Sunday',
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
}

export function weekHours(start = '08:00', end = '19:00'): Record<Weekday, DayHours> {
  return {
    sun: { start, end },
    mon: { start, end },
    tue: { start, end },
    wed: { start, end },
    thu: { start, end },
    fri: { start, end },
    sat: { start, end },
  }
}

export function seedSchedulingSettings(): SchedulingSettings {
  return {
    operatingHours: weekHours(),
    latestFinishTime: '19:00',
    startTimeStepMinutes: 30,
    setupMinutes: 15,
    travelBufferMinutes: 30,
    bookingHorizonDays: 30,
    holdMinutes: 10,
    bnplGraceMinutes: 10,
  }
}

export function parseClock(value: string): number {
  const [hour, minute] = value.split(':').map(Number)
  return (hour || 0) * 60 + (minute || 0)
}

export function formatClock(minutes: number): string {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export function atClock(date: string, time: string): number {
  return new Date(`${date}T${time}:00`).getTime()
}

export function weekdayOf(date: string): Weekday {
  return WEEKDAYS[new Date(`${date}T12:00:00`).getDay()] ?? 'sun'
}

export function runtimeMinutes(items: RuntimeItem[], vehicleSize: VehicleSize): number {
  return items.reduce((sum, item) => sum + (item.runtimeMinutes[vehicleSize] || 0), 0)
}

export function visitMinutes(items: RuntimeItem[], vehicleSize: VehicleSize, settings: SchedulingSettings): number {
  return runtimeMinutes(items, vehicleSize) + settings.setupMinutes
}

export function totalBlockMinutes(
  items: RuntimeItem[],
  vehicleSize: VehicleSize,
  settings: SchedulingSettings,
): number {
  return runtimeMinutes(items, vehicleSize) + settings.setupMinutes + settings.travelBufferMinutes
}

/** Intervals [a, b) and [c, d) overlap when a < d and c < b. */
export function intervalsOverlap(a: number, b: number, c: number, d: number): boolean {
  return a < d && c < b
}

function blocking(booking: ScheduleBooking, now: number, ignore: Set<string>): boolean {
  if (ignore.has(booking.id)) return false
  if (booking.status === 'confirmed') return true
  if (booking.status !== 'hold' && booking.status !== 'payment_pending') return false
  return (booking.expiresAt ?? 0) > now
}

function rigBlocks(rig: Rig, bookings: ScheduleBooking[], now: number, ignore: Set<string>): { start: number; end: number }[] {
  const blocks = rig.mockBusyBlocks.map((block) => ({
    start: Date.parse(block.start),
    end: Date.parse(block.end),
  }))
  for (const booking of bookings) {
    if (booking.rigId !== rig.id || !blocking(booking, now, ignore)) continue
    const start = Date.parse(booking.start)
    const end = Date.parse(booking.end)
    if (Number.isFinite(start) && Number.isFinite(end)) blocks.push({ start, end })
  }
  return blocks.filter((block) => Number.isFinite(block.start) && Number.isFinite(block.end))
}

function fits(hours: DayHours, date: string, startMs: number, endMs: number): boolean {
  if (hours === 'off') return false
  return startMs >= atClock(date, hours.start) && endMs <= atClock(date, hours.end)
}

export function getAvailableStartTimes(
  date: string,
  items: RuntimeItem[],
  vehicleSize: VehicleSize,
  state: ScheduleState,
): StartOption[] {
  if (!items.length || runtimeMinutes(items, vehicleSize) <= 0) return []
  const hours = state.settings.operatingHours[weekdayOf(date)]
  if (!hours || hours === 'off') return []

  const rawStep = state.settings.startTimeStepMinutes
  const step = Math.max(5, Number.isFinite(rawStep) ? rawStep : 30)
  const block = totalBlockMinutes(items, vehicleSize, state.settings)
  const visit = visitMinutes(items, vehicleSize, state.settings)
  const latest = atClock(date, state.settings.latestFinishTime)
  const open = parseClock(hours.start)
  const close = parseClock(hours.end)
  const ignore = new Set(state.ignoreBookingIds ?? [])
  const rigs = state.rigs.filter((rig) => rig.active)
  const options: StartOption[] = []

  for (let cursor = open; cursor < close; cursor += step) {
    const time = formatClock(cursor)
    const start = atClock(date, time)
    if (start <= state.now) continue
    const workEnd = start + visit * 60_000
    const blockEnd = start + block * 60_000
    if (workEnd > latest) continue
    if (!fits(hours, date, start, workEnd)) continue
    const rig = rigs.find((candidate) => {
      const shift = candidate.workingHours[weekdayOf(date)]
      if (!fits(shift, date, start, blockEnd)) return false
      const blocks = rigBlocks(candidate, state.bookings, state.now, ignore)
      return !blocks.some((busy) => intervalsOverlap(start, blockEnd, busy.start, busy.end))
    })
    if (!rig) continue
    options.push({ id: slotId(date, time), date, time, start, end: blockEnd, rigId: rig.id })
  }

  return options
}

export function horizonDates(now: number, days: number): string[] {
  const start = new Date(now)
  start.setHours(12, 0, 0, 0)
  const count = Math.max(1, days)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return toDateKey(date)
  })
}

export function listUpcoming(
  items: RuntimeItem[],
  vehicleSize: VehicleSize,
  state: ScheduleState,
  limit = 3,
): StartOption[] {
  const found: StartOption[] = []
  for (const date of horizonDates(state.now, state.settings.bookingHorizonDays)) {
    for (const option of getAvailableStartTimes(date, items, vehicleSize, state)) {
      found.push(option)
      if (found.length >= limit) return found
    }
  }
  return found
}
