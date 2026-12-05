import type { Booking, Cart, Catalog, ClubState, Hold, VehicleSize } from '../types'
import { SEED } from '../data/seed'
import { tomorrowKey } from './slots'

export const KEYS = {
  catalog: 'nle-catalog',
  cart: 'nle-cart',
  bookings: 'nle-bookings',
  holds: 'nle-holds',
  club: 'nle-club',
  session: 'nle-session',
} as const

export const EMPTY_CART: Cart = {
  vehicle: 'coupe',
  packageId: null,
  singleIds: [],
  couponCode: '',
  referralCode: '',
  slotId: null,
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function isCatalog(value: unknown): value is Catalog {
  if (!value || typeof value !== 'object') return false
  const catalog = value as Catalog
  return (
    catalog.version === 1 &&
    Array.isArray(catalog.packages) &&
    Array.isArray(catalog.singles) &&
    Boolean(catalog.settings)
  )
}

export function loadCatalog(): Catalog {
  const saved = readJson<unknown>(KEYS.catalog, null)
  if (isCatalog(saved)) return saved
  return structuredClone(SEED)
}

export function freshCatalog(): Catalog {
  return structuredClone(SEED)
}

export function sessionId(): string {
  const existing = sessionStorage.getItem(KEYS.session)
  if (existing) return existing
  const id = crypto.randomUUID()
  sessionStorage.setItem(KEYS.session, id)
  return id
}

function isVehicle(value: unknown): value is VehicleSize {
  return value === 'coupe' || value === 'mid' || value === 'full'
}

export function loadCart(): Cart {
  const saved = readJson<Partial<Cart>>(KEYS.cart, {})
  return {
    vehicle: isVehicle(saved.vehicle) ? saved.vehicle : 'coupe',
    packageId: typeof saved.packageId === 'string' ? saved.packageId : null,
    singleIds: Array.isArray(saved.singleIds)
      ? saved.singleIds.filter((id): id is string => typeof id === 'string')
      : [],
    couponCode: typeof saved.couponCode === 'string' ? saved.couponCode : '',
    referralCode: typeof saved.referralCode === 'string' ? saved.referralCode : '',
    slotId: typeof saved.slotId === 'string' ? saved.slotId : null,
  }
}

export function internalBooking(now = Date.now()): Booking {
  return {
    id: 'internal-buffer',
    internal: true,
    createdAt: new Date(now).toISOString(),
    name: 'Reserved',
    phone: '',
    email: '',
    address: '',
    city: '',
    vehicle: 'coupe',
    vehicleNote: '',
    packageId: 'silver',
    packageTitle: 'Silver',
    singles: [],
    couponCode: '',
    referralCode: '',
    discountLabel: '',
    lines: [],
    subtotal: 0,
    discount: 0,
    total: 0,
    payMethod: 'card',
    slotId: `${tomorrowKey(now)}|08:00`,
    durationMin: 90,
    blocksEvening: false,
  }
}

export function loadBookings(now = Date.now()): Booking[] {
  const saved = readJson<Booking[] | null>(KEYS.bookings, null)
  const list = Array.isArray(saved) && saved.length ? saved : [internalBooking(now)]
  return list.map((booking) => {
    if (!booking.internal) return booking
    const stamp = new Date(`${booking.slotId.replace('|', 'T')}:00`).getTime()
    if (!Number.isFinite(stamp) || stamp <= now) return { ...booking, slotId: `${tomorrowKey(now)}|08:00` }
    return booking
  })
}

export function loadHolds(now = Date.now()): Hold[] {
  const saved = readJson<Hold[]>(KEYS.holds, [])
  if (!Array.isArray(saved)) return []
  return saved.filter(
    (hold) =>
      hold &&
      typeof hold.slotId === 'string' &&
      typeof hold.sessionId === 'string' &&
      hold.expiresAt > now,
  )
}

export function loadClub(): ClubState {
  const saved = readJson<ClubState | null>(KEYS.club, null)
  return { active: Boolean(saved?.active) }
}
