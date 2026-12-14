export function formatMoney(value: number): string {
  const digits = Number.isInteger(value) ? 0 : 2
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatDuration(min: number): string {
  const hours = Math.floor(min / 60)
  const mins = min % 60
  if (hours && mins) return `${hours} hr ${mins} min`
  if (hours) return hours === 1 ? '1 hr' : `${hours} hr`
  return `${mins} min`
}

export function formatHm(min: number): string {
  const hours = Math.floor(min / 60)
  const mins = min % 60
  if (hours && mins) return `${hours}h ${mins}m`
  if (hours) return `${hours}h`
  return `${mins}m`
}

export function formatClockTime(value: number | Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(date)
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** One installment: menu total / 4, rounded to the cent. The charge stays the menu total. */
export function fourPay(total: number): number {
  return Math.round((total / 4) * 100) / 100
}

export function installmentAmounts(total: number, count = 4): number[] {
  const cents = Math.round(total * 100)
  const base = Math.floor(cents / count)
  const amounts = Array.from({ length: count }, () => base)
  amounts[count - 1] = cents - base * (count - 1)
  return amounts.map((c) => c / 100)
}

export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `1${digits}`
  return digits
}

export function telHref(phone: string): string {
  return `tel:+${phoneDigits(phone)}`
}

export function waHref(phone: string): string {
  return `https://wa.me/${phoneDigits(phone)}`
}

export function vehicleLabel(id: string): string {
  if (id === 'mid') return 'Mid-Size SUV / Crossover'
  if (id === 'full') return 'Full-Size SUV / Truck / Van'
  return 'Coupe / Sedan'
}

export function payLabel(id: string): string {
  if (id === 'apple') return 'Apple Pay'
  if (id === 'google') return 'Google Pay'
  if (id === 'affirm') return 'Affirm'
  if (id === 'afterpay') return 'Afterpay'
  if (id === 'klarna') return 'Klarna'
  if (id === 'zip') return 'Zip'
  if (id === 'installments') return 'Affirm'
  return 'Card'
}
