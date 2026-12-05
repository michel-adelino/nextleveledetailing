import type { Booking } from '../types'
import { splitSlot } from './slots'

function stamp(date: string, time: string): string {
  return `${date.replace(/-/g, '')}T${time.replace(':', '')}00`
}

function endStamp(date: string, time: string, minutes: number): string {
  const end = new Date(`${date}T${time}:00`)
  end.setMinutes(end.getMinutes() + minutes)
  const y = end.getFullYear()
  const m = String(end.getMonth() + 1).padStart(2, '0')
  const d = String(end.getDate()).padStart(2, '0')
  const hh = String(end.getHours()).padStart(2, '0')
  const mm = String(end.getMinutes()).padStart(2, '0')
  return `${y}${m}${d}T${hh}${mm}00`
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

export function bookingIcs(booking: Booking): string {
  const { date, time } = splitSlot(booking.slotId)
  const services = [booking.packageTitle, ...booking.singles.map((item) => item.title)]
    .filter(Boolean)
    .join(', ')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Next Level E-Detailing//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${booking.id}@nextleveledetailing.com`,
    `DTSTAMP:${stamp(date, time)}`,
    `DTSTART:${stamp(date, time)}`,
    `DTEND:${endStamp(date, time, booking.durationMin)}`,
    'SUMMARY:Next Level E-Detailing',
    `LOCATION:${escapeIcs(booking.address)}`,
    `DESCRIPTION:${escapeIcs(services)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function downloadIcs(booking: Booking): void {
  const blob = new Blob([bookingIcs(booking)], { type: 'text/calendar' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'next-level-detailing.ics'
  link.click()
  URL.revokeObjectURL(url)
}
