export function toDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function slotId(date: string, time: string): string {
  return `${date}|${time}`
}

export function splitSlot(id: string): { date: string; time: string } {
  const [date, time] = id.split('|')
  return { date: date ?? '', time: time ?? '' }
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
