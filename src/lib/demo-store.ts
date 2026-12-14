import { seedRigs } from '../data/seed'
import type {
  Area,
  Booking,
  BookingStatus,
  Catalog,
  CatalogItem,
  Customer,
  DemoState,
  PayMethod,
  Rig,
  SchedulingSettings,
  VehicleSize,
} from '../types'
import { atClock, seedSchedulingSettings, weekHours } from './scheduling'
import { splitSlot } from './slots'
import {
  EMPTY_CART,
  KEYS,
  freshCatalog,
  loadCart,
  loadCatalog,
  loadClub,
  loadHolds,
  loadLegacyBookings,
  readJson,
  writeJson,
} from './storage'

export const DEMO_KEY = 'nle-demo'

const PAYS: PayMethod[] = ['card', 'apple', 'google', 'affirm', 'afterpay', 'klarna', 'zip']
const STATUSES: BookingStatus[] = ['hold', 'payment_pending', 'confirmed', 'released', 'refunded']

function isPay(value: unknown): value is PayMethod {
  return typeof value === 'string' && PAYS.includes(value as PayMethod)
}

function isStatus(value: unknown): value is BookingStatus {
  return typeof value === 'string' && STATUSES.includes(value as BookingStatus)
}

function isVehicle(value: unknown): value is VehicleSize {
  return value === 'coupe' || value === 'mid' || value === 'full'
}

function mergeItem(item: CatalogItem, base: CatalogItem | undefined): CatalogItem {
  const runtime = item.runtimeMinutes ?? base?.runtimeMinutes ?? {
    coupe: item.durationMin || base?.durationMin || 60,
    mid: item.durationMin || base?.durationMin || 60,
    full: item.durationMin || base?.durationMin || 60,
  }
  return {
    ...(base ?? item),
    ...item,
    runtimeMinutes: runtime,
    durationMin: runtime.coupe,
    active: item.active ?? base?.active ?? true,
    checklist: Array.isArray(item.checklist) ? item.checklist : base?.checklist ?? [],
    prices: item.prices ?? base?.prices ?? { coupe: 0, mid: 0, full: 0 },
  }
}

function mergeArea(area: Area, base: Area | undefined): Area {
  return {
    ...(base ?? area),
    ...area,
    active: area.active ?? true,
    localNotes: area.localNotes || area.local || base?.localNotes || '',
    uniqueIntro: area.uniqueIntro || area.body || base?.uniqueIntro || '',
    zipCodes: area.zipCodes?.length ? area.zipCodes : base?.zipCodes ?? [],
    neighborhoods: area.neighborhoods?.length ? area.neighborhoods : base?.neighborhoods ?? [],
    landmarks: area.landmarks?.length ? area.landmarks : base?.landmarks ?? [],
    faqs: area.faqs?.length ? area.faqs : base?.faqs ?? [],
  }
}

export function normalizeCatalog(saved: Catalog | null | undefined): Catalog {
  const seed = freshCatalog()
  if (!saved) return seed
  return {
    ...seed,
    ...saved,
    version: 1,
    settings: { ...seed.settings, ...saved.settings },
    packages: (saved.packages ?? seed.packages).map((item) =>
      mergeItem(item, seed.packages.find((entry) => entry.id === item.id)),
    ),
    singles: (saved.singles ?? seed.singles).map((item) =>
      mergeItem(item, seed.singles.find((entry) => entry.id === item.id)),
    ),
    coupons: saved.coupons ?? seed.coupons,
    faqs: saved.faqs ?? seed.faqs,
    reviews: saved.reviews ?? seed.reviews,
    socials: saved.socials ?? seed.socials,
    areas: (saved.areas ?? seed.areas).map((area) =>
      mergeArea(area, seed.areas.find((entry) => entry.slug === area.slug)),
    ),
  }
}

function citySlugFor(name: string, areas: Area[]): string {
  return areas.find((area) => area.name === name)?.slug ?? ''
}

function migrateBooking(raw: unknown, areas: Area[]): Booking | null {
  if (!raw || typeof raw !== 'object') return null
  const row = raw as Partial<Booking> & { internal?: boolean; keysReturnedAt?: string }
  if (row.internal) return null
  if (typeof row.id !== 'string') return null
  const slotId = typeof row.slotId === 'string' ? row.slotId : ''
  const { date, time } = splitSlot(slotId)
  const startMs = typeof row.start === 'string' && Number.isFinite(Date.parse(row.start))
    ? Date.parse(row.start)
    : date && time
      ? atClock(date, time)
      : NaN
  if (!Number.isFinite(startMs)) return null
  const duration = typeof row.durationMin === 'number' ? row.durationMin : 90
  const endMs = typeof row.end === 'string' && Number.isFinite(Date.parse(row.end))
    ? Date.parse(row.end)
    : startMs + (duration + 15 + 30) * 60_000
  const vehicle = isVehicle(row.vehicle) ? row.vehicle : 'coupe'
  const rawPay = (raw as { payMethod?: string }).payMethod
  const payMethod = rawPay === 'installments' ? 'affirm' : isPay(rawPay) ? rawPay : 'card'
  const status = isStatus(row.status) ? row.status : 'confirmed'
  const singles = Array.isArray(row.singles) ? row.singles : []
  const items = Array.isArray(row.items) && row.items.length
    ? row.items
    : [
        ...(row.packageId ? [{ id: row.packageId, title: row.packageTitle || row.packageId }] : []),
        ...singles.map((item) => ({ id: item.id, title: item.title })),
      ]
  return {
    id: row.id,
    createdAt: row.createdAt || new Date(startMs).toISOString(),
    name: row.name || '',
    phone: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    city: row.city || '',
    vehicle,
    vehicleNote: row.vehicleNote || '',
    packageId: row.packageId ?? null,
    packageTitle: row.packageTitle ?? null,
    singles,
    couponCode: row.couponCode || '',
    referralCode: row.referralCode || '',
    discountLabel: row.discountLabel || '',
    lines: Array.isArray(row.lines) ? row.lines : [],
    subtotal: row.subtotal ?? 0,
    discount: row.discount ?? 0,
    total: row.total ?? 0,
    payMethod,
    slotId: slotId || `${date}|${time}`,
    durationMin: duration,
    rigId: row.rigId || 'rig-1',
    start: new Date(startMs).toISOString(),
    end: new Date(endMs).toISOString(),
    status,
    expiresAt: typeof row.expiresAt === 'number' ? row.expiresAt : undefined,
    customerId: row.customerId || '',
    items,
    vehicleSize: isVehicle(row.vehicleSize) ? row.vehicleSize : vehicle,
    citySlug: row.citySlug || citySlugFor(row.city || '', areas),
    utmSource: row.utmSource || '',
    sessionId: row.sessionId,
    finishedAt: row.finishedAt || row.keysReturnedAt,
    reviewScheduledAt: row.reviewScheduledAt,
    reviewSentAt: row.reviewSentAt,
  }
}

function holdsToBookings(areas: Area[]): Booking[] {
  return loadHolds()
    .map((hold) =>
      migrateBooking(
        {
          id: `hold-${hold.sessionId}-${hold.slotId}`,
          slotId: hold.slotId,
          sessionId: hold.sessionId,
          expiresAt: hold.expiresAt,
          status: 'hold',
          createdAt: new Date().toISOString(),
          durationMin: 90,
        },
        areas,
      ),
    )
    .filter((booking): booking is Booking => Boolean(booking))
}

function normalizeScheduling(value: Partial<SchedulingSettings> | null | undefined): SchedulingSettings {
  const seed = seedSchedulingSettings()
  if (!value) return seed
  return {
    ...seed,
    ...value,
    operatingHours: value.operatingHours ?? seed.operatingHours,
  }
}

function normalizeRigs(value: unknown): Rig[] {
  if (!Array.isArray(value) || !value.length) return seedRigs()
  const hours = weekHours()
  return value
    .filter((rig): rig is Rig => Boolean(rig) && typeof rig === 'object' && typeof (rig as Rig).id === 'string')
    .map((rig) => ({
      ...rig,
      technicianName: rig.technicianName || '',
      active: rig.active ?? true,
      color: rig.color || '#D4AF37',
      workingHours: rig.workingHours ?? hours,
      googleCalendarConnected: Boolean(rig.googleCalendarConnected),
      mockBusyBlocks: Array.isArray(rig.mockBusyBlocks) ? rig.mockBusyBlocks : [],
    }))
}

function normalizeCustomers(value: unknown): Customer[] {
  if (!Array.isArray(value)) return []
  return value
    .filter(
      (customer): customer is Customer =>
        Boolean(customer) && typeof customer === 'object' && typeof (customer as Customer).id === 'string',
    )
    .map((customer) => ({
      id: customer.id,
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      referralCode: customer.referralCode || '',
      referredBy: customer.referredBy || '',
      clubStatus:
        customer.clubStatus === 'subscriber' || customer.clubStatus === 'gold_for_silver' ? customer.clubStatus : 'none',
      anonymized: Boolean(customer.anonymized),
    }))
}

export function freshDemo(now = Date.now()): DemoState {
  return {
    version: 2,
    catalog: freshCatalog(),
    scheduling: seedSchedulingSettings(),
    rigs: seedRigs(now),
    customers: [],
    bookings: [],
    cart: { ...EMPTY_CART },
    club: { active: false },
  }
}

function landingCart(cart: DemoState['cart']): DemoState['cart'] {
  try {
    const params = new URLSearchParams(window.location.search)
    const utm = params.get('utm_source')
    const city = params.get('city')
    return {
      ...cart,
      utmSource: utm || cart.utmSource,
      citySlug: city || cart.citySlug,
    }
  } catch {
    return cart
  }
}

function fromLegacy(): DemoState {
  const catalog = normalizeCatalog(loadCatalog())
  const bookings = loadLegacyBookings()
    .map((row) => migrateBooking(row, catalog.areas))
    .filter((booking): booking is Booking => Boolean(booking))
  const holds = holdsToBookings(catalog.areas).filter(
    (hold) => !bookings.some((booking) => booking.slotId === hold.slotId && booking.sessionId === hold.sessionId),
  )
  return {
    version: 2,
    catalog,
    scheduling: seedSchedulingSettings(),
    rigs: seedRigs(),
    customers: [],
    bookings: [...bookings, ...holds],
    cart: loadCart(),
    club: loadClub(),
  }
}

function isDemo(value: unknown): value is DemoState {
  if (!value || typeof value !== 'object') return false
  const demo = value as DemoState
  return demo.version === 2 && Boolean(demo.catalog) && Array.isArray(demo.rigs) && Array.isArray(demo.bookings)
}

export function loadDemo(): DemoState {
  try {
    const saved = readJson<unknown>(DEMO_KEY, null)
    if (isDemo(saved)) {
      const catalog = normalizeCatalog(saved.catalog)
      return landingCartState({
        version: 2,
        catalog,
        scheduling: normalizeScheduling(saved.scheduling),
        rigs: normalizeRigs(saved.rigs),
        customers: normalizeCustomers(saved.customers),
        bookings: saved.bookings
          .map((row) => migrateBooking(row, catalog.areas))
          .filter((booking): booking is Booking => Boolean(booking)),
        cart: {
          ...EMPTY_CART,
          ...saved.cart,
          vehicle: saved.cart?.vehicle === 'mid' || saved.cart?.vehicle === 'full' ? saved.cart.vehicle : 'coupe',
          singleIds: Array.isArray(saved.cart?.singleIds)
            ? saved.cart.singleIds.filter((id): id is string => typeof id === 'string')
            : [],
          packageId: typeof saved.cart?.packageId === 'string' ? saved.cart.packageId : null,
          slotId: typeof saved.cart?.slotId === 'string' ? saved.cart.slotId : null,
          rigId: typeof saved.cart?.rigId === 'string' ? saved.cart.rigId : null,
          citySlug: typeof saved.cart?.citySlug === 'string' ? saved.cart.citySlug : '',
          utmSource: typeof saved.cart?.utmSource === 'string' ? saved.cart.utmSource : '',
          couponCode: typeof saved.cart?.couponCode === 'string' ? saved.cart.couponCode : '',
          referralCode: typeof saved.cart?.referralCode === 'string' ? saved.cart.referralCode : '',
        },
        club: { active: Boolean(saved.club?.active) },
      })
    }
    const legacy = readJson<unknown>(KEYS.catalog, null)
    if (legacy) return landingCartState(fromLegacy())
  } catch {
    return landingCartState(freshDemo())
  }
  return landingCartState(freshDemo())
}

function landingCartState(demo: DemoState): DemoState {
  return { ...demo, cart: landingCart(demo.cart) }
}

export function saveDemo(demo: DemoState): void {
  writeJson(DEMO_KEY, demo)
}

export function resetDemo(): DemoState {
  try {
    localStorage.removeItem(DEMO_KEY)
    for (const key of Object.values(KEYS)) {
      if (key !== KEYS.session) localStorage.removeItem(key)
    }
  } catch {
    /* ignore a blocked storage API and still return seed data */
  }
  return freshDemo()
}

