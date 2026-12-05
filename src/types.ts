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
  durationMin: number
  prices: Prices
  installments?: number
  poster: string
  videoUrl: string
  blocksEvening?: boolean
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

export type Cart = {
  vehicle: VehicleSize
  packageId: string | null
  singleIds: string[]
  couponCode: string
  referralCode: string
  slotId: string | null
}

export type PayMethod = 'card' | 'apple' | 'google' | 'installments'

export type Booking = {
  id: string
  internal?: boolean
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
  blocksEvening: boolean
  keysReturnedAt?: string
}

export type Hold = {
  slotId: string
  sessionId: string
  expiresAt: number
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
  blocksEvening: boolean
  minutes: number
}
