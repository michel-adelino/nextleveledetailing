/** coupe = coupe_sedan, mid = midsize_suv, full = fullsize_suv_truck_van */
export type VehicleSize = 'coupe' | 'mid' | 'full'

export const VEHICLES: { id: VehicleSize; label: string }[] = [
  { id: 'coupe', label: 'Coupe / Sedan' },
  { id: 'mid', label: 'Mid-Size SUV / Crossover' },
  { id: 'full', label: 'Full-Size SUV / Truck / Van' },
]

export type Prices = Record<VehicleSize, number>

export type CatalogItem = {
  id: string
  slug: string
  kind: 'package' | 'single'
  tier?: 'silver' | 'gold' | 'platinum' | 'diamond'
  title: string
  short: string
  description: string
  checklist: string[]
  caution?: string
  /** Coupe / sedan runtime. Kept equal to runtimeMinutes.coupe. */
  durationMin: number
  runtimeMinutes: Prices
  prices: Prices
  installments?: number
  poster: string
  videoUrl: string
  active: boolean
}

export type Coupon = {
  code: string
  label: string
  percent?: number
  amount?: number
}

export type Faq = { q: string; a: string }

export type Review = { name: string; area: string; text: string }

export type Social = { id: string; short: string; label: string; href: string }

export type Area = {
  slug: string
  name: string
  headline: string
  body: string
  local: string
  zipCodes: string[]
  neighborhoods: string[]
  landmarks: string[]
  localNotes: string
  uniqueIntro: string
  faqs: Faq[]
  active: boolean
}

export type Settings = {
  phone: string
  phoneDisplay: string
  email: string
  heroVideo: string
  polishVideo: string
  afterVideo: string
  clubMonthly: number
  clubHeadline: string
  clubBody: string
  referralCode: string
  referralOff: number
  reviewDelayMinutes: number
  googleReviewUrl: string
  reviewMessage: string
}

export type Catalog = {
  version: 1
  settings: Settings
  packages: CatalogItem[]
  singles: CatalogItem[]
  coupons: Coupon[]
  faqs: Faq[]
  reviews: Review[]
  socials: Social[]
  areas: Area[]
}

export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat'

export type DayHours = { start: string; end: string } | 'off'

export type BusyBlock = { start: string; end: string }

export type Rig = {
  id: string
  name: string
  technicianName: string
  active: boolean
  color: string
  workingHours: Record<Weekday, DayHours>
  googleCalendarConnected: boolean
  mockBusyBlocks: BusyBlock[]
}

export type SchedulingSettings = {
  operatingHours: Record<Weekday, DayHours>
  latestFinishTime: string
  startTimeStepMinutes: number
  setupMinutes: number
  travelBufferMinutes: number
  bookingHorizonDays: number
  holdMinutes: number
  bnplGraceMinutes: number
}

export type Cart = {
  vehicle: VehicleSize
  packageId: string | null
  singleIds: string[]
  couponCode: string
  referralCode: string
  slotId: string | null
  rigId: string | null
  citySlug: string
  utmSource: string
}

export type PayMethod = 'card' | 'apple' | 'google' | 'affirm' | 'afterpay' | 'klarna' | 'zip'

export type BookingStatus = 'hold' | 'payment_pending' | 'confirmed' | 'released' | 'refunded'

export type Booking = {
  id: string
  createdAt: string
  name: string
  phone: string
  email: string
  address: string
  city: string
  vehicle: VehicleSize
  vehicleNote: string
  packageId: string | null
  packageTitle: string | null
  singles: { id: string; title: string; price: number }[]
  couponCode: string
  referralCode: string
  discountLabel: string
  lines: { title: string; amount: number }[]
  subtotal: number
  discount: number
  total: number
  payMethod: PayMethod
  slotId: string
  durationMin: number
  rigId: string
  start: string
  end: string
  status: BookingStatus
  expiresAt?: number
  customerId: string
  items: { id: string; title: string }[]
  vehicleSize: VehicleSize
  citySlug: string
  utmSource: string
  sessionId?: string
  finishedAt?: string
  reviewScheduledAt?: string
  reviewSentAt?: string
}

/** Legacy checkout holds, read once when migrating older demo data. */
export type Hold = {
  slotId: string
  sessionId: string
  expiresAt: number
}

export type ClubStatus = 'none' | 'gold_for_silver' | 'subscriber'

export type Customer = {
  id: string
  name: string
  phone: string
  email: string
  referralCode: string
  referredBy: string
  clubStatus: ClubStatus
  anonymized: boolean
}

export type ClubState = { active: boolean }

export type GuestInput = {
  name: string
  phone: string
  email: string
  address: string
  city: string
  vehicleNote: string
  payMethod: PayMethod
  waiverWalk: boolean
  waiverRoof: boolean
  waiverVideo: boolean
}

export type QuoteLine = { id: string; title: string; amount: number }

export type Quote = {
  lines: QuoteLine[]
  subtotal: number
  discount: number
  total: number
  discountLabel: string
  couponMessage: string
  count: number
  minutes: number
}

export type DemoState = {
  version: 2
  catalog: Catalog
  scheduling: SchedulingSettings
  rigs: Rig[]
  customers: Customer[]
  bookings: Booking[]
  cart: Cart
  club: ClubState
}
