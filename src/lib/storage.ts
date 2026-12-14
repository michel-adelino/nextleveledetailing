import type { Cart, Catalog, ClubState, Hold, VehicleSize } from '../types'
import { SEED } from '../data/seed'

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
  rigId: null,
  citySlug: '',
  utmSource: '',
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
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* demo storage can be full or blocked; the in-memory store still works */
  }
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
  try {
    const existing = sessionStorage.getItem(KEYS.session)
    if (existing) return existing
    const id = crypto.randomUUID()
    sessionStorage.setItem(KEYS.session, id)
    return id
  } catch {
    return 'demo-session'
  }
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
    rigId: typeof saved.rigId === 'string' ? saved.rigId : null,
    citySlug: typeof saved.citySlug === 'string' ? saved.citySlug : '',
    utmSource: typeof saved.utmSource === 'string' ? saved.utmSource : '',
  }
}

export function loadLegacyBookings(): unknown[] {
  const saved = readJson<unknown>(KEYS.bookings, null)
  return Array.isArray(saved) ? saved : []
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
