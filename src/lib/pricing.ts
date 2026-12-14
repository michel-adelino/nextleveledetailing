import type { Cart, Catalog, CatalogItem, Quote } from '../types'
import { formatMoney } from './format'

export function allItems(catalog: Catalog): CatalogItem[] {
  return [...catalog.packages, ...catalog.singles]
}

export function findItem(catalog: Catalog, id: string | null | undefined): CatalogItem | undefined {
  if (!id) return undefined
  return allItems(catalog).find((item) => item.id === id || item.slug === id)
}

export function isLive(item: { active?: boolean }): boolean {
  return item.active !== false
}

export function cartItems(catalog: Catalog, cart: Cart): CatalogItem[] {
  const items: CatalogItem[] = []
  const pack = catalog.packages.find((item) => item.id === cart.packageId)
  if (pack && isLive(pack)) items.push(pack)
  for (const id of cart.singleIds) {
    const single = catalog.singles.find((item) => item.id === id)
    if (single && isLive(single)) items.push(single)
  }
  return items
}

export function computeQuote(catalog: Catalog, cart: Cart): Quote {
  const items = cartItems(catalog, cart)
  const lines = items.map((item) => ({
    id: item.id,
    title: item.title,
    amount: item.prices[cart.vehicle],
  }))
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0)
  const code = cart.couponCode.trim().toLowerCase()
  const referral = cart.referralCode.trim().toUpperCase()
  const coupon = code
    ? catalog.coupons.find((item) => item.code.trim().toLowerCase() === code)
    : undefined

  let discount = 0
  let discountLabel = ''
  let couponMessage = ''

  if (code && !coupon) {
    couponMessage = 'That coupon is not active.'
  } else if (coupon && subtotal > 0) {
    discount = coupon.percent
      ? Math.round(subtotal * (coupon.percent / 100))
      : Math.min(subtotal, coupon.amount ?? 0)
    discountLabel = coupon.percent
      ? `${coupon.code.toUpperCase()} · ${coupon.percent}%`
      : `${coupon.code.toUpperCase()} · ${formatMoney(coupon.amount ?? 0)}`
    if (referral) couponMessage = 'Coupon applied. Clear it to use a referral code.'
  } else if (referral && referral === catalog.settings.referralCode.trim().toUpperCase() && subtotal > 0) {
    discount = Math.min(subtotal, catalog.settings.referralOff)
    discountLabel = 'Neighbor referral'
  } else if (referral) {
    couponMessage = 'That referral code is not active.'
  }

  return {
    lines,
    subtotal,
    discount,
    total: Math.max(0, subtotal - discount),
    discountLabel,
    couponMessage,
    count: lines.length,
    minutes: items.reduce((sum, item) => sum + (item.runtimeMinutes?.[cart.vehicle] ?? item.durationMin), 0),
  }
}

export function diamondOffer(catalog: Catalog, cart: Cart): { sum: number; target: number } | null {
  const diamond = catalog.packages.find((item) => item.id === 'diamond')
  if (!diamond || cart.packageId === 'diamond') return null
  const sum = cart.singleIds.reduce((total, id) => {
    const item = catalog.singles.find((single) => single.id === id)
    return total + (item ? item.prices[cart.vehicle] : 0)
  }, 0)
  const target = diamond.prices[cart.vehicle]
  if (sum <= 0 || sum < target * 0.85) return null
  return { sum, target }
}
