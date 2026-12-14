import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createContext, useContext } from 'react'
import { loadDemo, resetDemo, saveDemo } from '../lib/demo-store'
import { track } from '../lib/track'
import { cartItems, computeQuote } from '../lib/pricing'
import { allItems } from '../lib/pricing'
import { formatSlot, splitSlot } from '../lib/slots'
import { getAvailableStartTimes, listUpcoming, visitMinutes } from '../lib/scheduling'
import type { ScheduleState, StartOption } from '../lib/scheduling'
import { EMPTY_CART, sessionId } from '../lib/storage'
import type {
  Area,
  Booking,
  BookingStatus,
  Cart,
  Catalog,
  CatalogItem,
  ClubState,
  Customer,
  DemoState,
  GuestInput,
  PayMethod,
  Quote,
  Rig,
  SchedulingSettings,
  VehicleSize,
} from '../types'

type PayResult =
  | { ok: true; id: string; refunded: boolean; demo: DemoState }
  | { ok: false; error: string }

type Store = {
  catalog: Catalog
  cart: Cart
  bookings: Booking[]
  customers: Customer[]
  rigs: Rig[]
  scheduling: SchedulingSettings
  club: ClubState
  sessionId: string
  quote: Quote
  patchCatalog: (recipe: (catalog: Catalog) => Catalog) => void
  setScheduling: (next: SchedulingSettings) => void
  setRigs: (next: Rig[]) => void
  resetDemoData: () => DemoState
  setVehicle: (vehicle: VehicleSize) => void
  togglePackage: (id: string) => void
  toggleSingle: (id: string) => void
  setCouponCode: (code: string) => void
  setReferralCode: (code: string) => void
  applyDiamond: () => void
  setCitySlug: (slug: string) => void
  setUtmSource: (source: string) => void
  selectSlot: (slotId: string, rigId: string) => void
  ensureHold: () => string | null
  releaseHold: () => void
  fastForwardHold: () => void
  beginBnpl: (method: PayMethod) => void
  openBnpl: (input: GuestInput) => string | null
  endBnpl: () => string | null
  approvePayment: (input: GuestInput, late: boolean) => { ok: true; id: string; refunded: boolean } | { ok: false; error: string }
  placeBooking: (input: GuestInput) => { ok: true; id: string; refunded: boolean } | { ok: false; error: string }
  takeSlot: (slotId: string) => string
  holdForMove: (bookingId: string, slotId: string) => string | null
  reschedule: (id: string, slotId: string) => string | null
  finishJob: (id: string) => void
  sendReview: (id: string) => void
  setClubActive: (active: boolean) => void
  updateCustomer: (id: string, patch: Partial<Customer>) => void
  anonymizeCustomer: (id: string) => void
}

const StoreContext = createContext<Store | null>(null)

function scheduleOf(demo: DemoState, sid: string, extra: string[] = []): ScheduleState {
  const own = demo.bookings
    .filter((booking) => booking.sessionId === sid && (booking.status === 'hold' || booking.status === 'payment_pending'))
    .map((booking) => booking.id)
  return {
    now: Date.now(),
    settings: demo.scheduling,
    rigs: demo.rigs,
    bookings: demo.bookings,
    ignoreBookingIds: [...own, ...extra],
  }
}

function ownHold(demo: DemoState, sid: string, now = Date.now()): Booking | undefined {
  return demo.bookings.find(
    (booking) =>
      booking.sessionId === sid &&
      booking.slotId === demo.cart.slotId &&
      (booking.status === 'hold' || booking.status === 'payment_pending') &&
      (booking.expiresAt ?? 0) > now,
  )
}

function runtimesFor(demo: DemoState, booking: Booking): CatalogItem[] {
  const ids = [
    ...(booking.packageId ? [booking.packageId] : []),
    ...booking.singles.map((item) => item.id),
  ]
  return ids
    .map((id) => allItems(demo.catalog).find((item) => item.id === id))
    .filter((item): item is CatalogItem => Boolean(item))
}

function slotOpen(demo: DemoState, cart: Cart, sid: string, ignore: string[] = []): StartOption | undefined {
  if (!cart.slotId) return undefined
  const items = cartItems(demo.catalog, cart)
  if (!items.length) return undefined
  const { date } = splitSlot(cart.slotId)
  return getAvailableStartTimes(date, items, cart.vehicle, scheduleOf(demo, sid, ignore)).find(
    (option) => option.id === cart.slotId,
  )
}

function keepSlot(demo: DemoState, cart: Cart, sid: string): DemoState {
  if (!cart.slotId || slotOpen(demo, cart, sid)) return { ...demo, cart }
  return {
    ...demo,
    cart: { ...cart, slotId: null, rigId: null },
    bookings: demo.bookings.map((booking) =>
      booking.sessionId === sid && (booking.status === 'hold' || booking.status === 'payment_pending')
        ? { ...booking, status: 'released' }
        : booking,
    ),
  }
}

function draftBooking(
  demo: DemoState,
  option: StartOption,
  sid: string,
  status: BookingStatus,
  expiresAt?: number,
): Booking {
  const quote = computeQuote(demo.catalog, demo.cart)
  const items = cartItems(demo.catalog, demo.cart)
  const pack = items.find((item) => item.kind === 'package')
  const city = demo.catalog.areas.find((area) => area.slug === demo.cart.citySlug)?.name ?? ''
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    name: '',
    phone: '',
    email: '',
    address: '',
    city,
    vehicle: demo.cart.vehicle,
    vehicleNote: '',
    packageId: pack?.id ?? null,
    packageTitle: pack?.title ?? null,
    singles: items
      .filter((item) => item.kind === 'single')
      .map((item) => ({ id: item.id, title: item.title, price: item.prices[demo.cart.vehicle] })),
    couponCode: demo.cart.couponCode.trim(),
    referralCode: quote.discountLabel === 'Neighbor referral' ? demo.cart.referralCode.trim() : '',
    discountLabel: quote.discountLabel,
    lines: quote.lines,
    subtotal: quote.subtotal,
    discount: quote.discount,
    total: quote.total,
    payMethod: 'card',
    slotId: option.id,
    durationMin: visitMinutes(items, demo.cart.vehicle, demo.scheduling),
    rigId: option.rigId,
    start: new Date(option.start).toISOString(),
    end: new Date(option.end).toISOString(),
    status,
    expiresAt,
    customerId: '',
    items: items.map((item) => ({ id: item.id, title: item.title })),
    vehicleSize: demo.cart.vehicle,
    citySlug: demo.cart.citySlug,
    utmSource: demo.cart.utmSource,
    sessionId: sid,
  }
}

function validateGuest(demo: DemoState, input: GuestInput): string | null {
  if (!cartItems(demo.catalog, demo.cart).length) return 'Add a service first.'
  if (!demo.cart.slotId) return 'Choose a start time.'
  if (!input.name.trim() || !input.address.trim()) return 'Name and address are required.'
  if (input.phone.replace(/\D/g, '').length < 10) return 'Enter a phone number we can text.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Enter an email for the confirmation.'
  const known = demo.catalog.areas.some((area) => area.active !== false && area.name === input.city)
  if (input.city === 'extended' || !known) {
    return 'Online booking covers the core corridor. Call or text for extended-area and high-ticket scheduling.'
  }
  if (!input.waiverWalk || !input.waiverRoof || !input.waiverVideo) {
    return 'The walk-around, roof rule, and video terms are required.'
  }
  return null
}

function applyGuest(booking: Booking, input: GuestInput, areas: Area[]): Booking {
  const area = areas.find((item) => item.name === input.city)
  return {
    ...booking,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    address: input.address.trim(),
    city: input.city,
    citySlug: area?.slug || booking.citySlug,
    vehicleNote: input.vehicleNote.trim(),
    payMethod: input.payMethod,
  }
}

function makeCode(name: string): string {
  const base = name.replace(/[^A-Za-z]/g, '').slice(0, 8).toUpperCase() || 'GUEST'
  return `${base}${Math.floor(10 + Math.random() * 89)}`
}

function attachCustomer(demo: DemoState, booking: Booking, input: GuestInput): { booking: Booking; customers: Customer[] } {
  const email = input.email.trim().toLowerCase()
  const code = demo.cart.referralCode.trim().toUpperCase()
  const neighbor = demo.catalog.settings.referralCode.trim().toUpperCase()
  const referrer = demo.customers.find((customer) => !customer.anonymized && customer.referralCode.toUpperCase() === code)
  const referredBy = referrer?.referralCode || (code && code === neighbor ? code : '')
  const pack = demo.catalog.packages.find((item) => item.id === booking.packageId)
  const unlocked = Boolean(pack && ['gold', 'platinum', 'diamond'].includes(pack.tier ?? ''))
  const clubStatus = demo.club.active ? 'subscriber' : unlocked ? 'gold_for_silver' : 'none'
  const existing = demo.customers.find((customer) => !customer.anonymized && customer.email.toLowerCase() === email)
  if (existing) {
    const next: Customer = {
      ...existing,
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      referredBy: existing.referredBy || referredBy,
      clubStatus: demo.club.active
        ? 'subscriber'
        : existing.clubStatus === 'subscriber'
          ? 'subscriber'
          : clubStatus === 'gold_for_silver'
            ? 'gold_for_silver'
            : existing.clubStatus,
    }
    return {
      booking: { ...booking, customerId: existing.id },
      customers: demo.customers.map((customer) => (customer.id === existing.id ? next : customer)),
    }
  }
  const customer: Customer = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    referralCode: makeCode(input.name),
    referredBy,
    clubStatus,
    anonymized: false,
  }
  return { booking: { ...booking, customerId: customer.id }, customers: [...demo.customers, customer] }
}

function clearedCart(cart: Cart): Cart {
  return { ...EMPTY_CART, vehicle: cart.vehicle, citySlug: cart.citySlug, utmSource: cart.utmSource }
}

function confirmHold(demo: DemoState, sid: string, input: GuestInput, late: boolean): PayResult {
  const error = validateGuest(demo, input)
  if (error) return { ok: false, error }
  const hold = ownHold(demo, sid)
  if (!hold) return { ok: false, error: 'Your hold expired. Choose the time again.' }
  const guest = applyGuest(hold, input, demo.catalog.areas)
  if (late) {
    const conflict: Booking = {
      ...hold,
      id: crypto.randomUUID(),
      name: 'Another customer',
      phone: '',
      email: '',
      address: '',
      status: 'confirmed',
      sessionId: 'other',
      expiresAt: undefined,
      customerId: '',
      createdAt: new Date().toISOString(),
    }
    const attached = attachCustomer(demo, { ...guest, status: 'refunded', expiresAt: undefined }, input)
    return {
      ok: true,
      id: hold.id,
      refunded: true,
      demo: {
        ...demo,
        customers: attached.customers,
        bookings: demo.bookings.map((booking) => (booking.id === hold.id ? attached.booking : booking)).concat(conflict),
        cart: clearedCart(demo.cart),
      },
    }
  }
  // In production, only Stripe's server webhook confirms a booking. The browser never marks it confirmed.
  const attached = attachCustomer(demo, { ...guest, status: 'confirmed', expiresAt: undefined }, input)
  return {
    ok: true,
    id: hold.id,
    refunded: false,
    demo: {
      ...demo,
      customers: attached.customers,
      bookings: demo.bookings.map((booking) => (booking.id === hold.id ? attached.booking : booking)),
      cart: clearedCart(demo.cart),
    },
  }
}

function releaseSession(demo: DemoState, sid: string, clearCart: boolean): DemoState {
  return {
    ...demo,
    bookings: demo.bookings.map((booking) =>
      booking.sessionId === sid && (booking.status === 'hold' || booking.status === 'payment_pending')
        ? { ...booking, status: 'released' }
        : booking,
    ),
    cart: clearCart ? { ...demo.cart, slotId: null, rigId: null } : demo.cart,
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [demo, setDemo] = useState<DemoState>(() => loadDemo())
  const demoRef = useRef(demo)
  demoRef.current = demo
  const [sid] = useState(() => sessionId())
  const quote = useMemo(() => computeQuote(demo.catalog, demo.cart), [demo.catalog, demo.cart])

  const update = (recipe: (current: DemoState) => DemoState) => {
    const next = recipe(demoRef.current)
    demoRef.current = next
    setDemo(next)
    return next
  }
  const updateRef = useRef(update)
  updateRef.current = update

  useEffect(() => {
    saveDemo(demo)
  }, [demo])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = demoRef.current
      const now = Date.now()
      const stale = current.bookings.some(
        (booking) =>
          (booking.status === 'hold' || booking.status === 'payment_pending') && (booking.expiresAt ?? Infinity) <= now,
      )
      if (!stale) return
      updateRef.current((prev) => ({
        ...prev,
        bookings: prev.bookings.map((booking) =>
          (booking.status === 'hold' || booking.status === 'payment_pending') && (booking.expiresAt ?? Infinity) <= now
            ? { ...booking, status: 'released' }
            : booking,
        ),
      }))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== 'nle-demo') return
      const next = loadDemo()
      demoRef.current = next
      setDemo(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<Store>(() => {
    const writeCart = (recipe: (cart: Cart) => Cart) => {
      update((current) => keepSlot(current, recipe(current.cart), sid))
    }

    return {
      catalog: demo.catalog,
      cart: demo.cart,
      bookings: demo.bookings,
      customers: demo.customers,
      rigs: demo.rigs,
      scheduling: demo.scheduling,
      club: demo.club,
      sessionId: sid,
      quote,
      patchCatalog: (recipe) => update((current) => ({ ...current, catalog: recipe(current.catalog) })),
      setScheduling: (next) => update((current) => ({ ...current, scheduling: next })),
      setRigs: (next) => update((current) => ({ ...current, rigs: next })),
      resetDemoData: () => {
        const fresh = resetDemo()
        demoRef.current = fresh
        setDemo(fresh)
        return fresh
      },
      setVehicle: (vehicle) => writeCart((cart) => ({ ...cart, vehicle })),
      togglePackage: (id) => writeCart((cart) => ({ ...cart, packageId: cart.packageId === id ? null : id })),
      toggleSingle: (id) =>
        writeCart((cart) => ({
          ...cart,
          singleIds: cart.singleIds.includes(id) ? cart.singleIds.filter((item) => item !== id) : [...cart.singleIds, id],
        })),
      setCouponCode: (code) => writeCart((cart) => ({ ...cart, couponCode: code })),
      setReferralCode: (code) => writeCart((cart) => ({ ...cart, referralCode: code })),
      applyDiamond: () => writeCart((cart) => ({ ...cart, packageId: 'diamond', singleIds: [] })),
      setCitySlug: (citySlug) =>
        update((current) => (current.cart.citySlug === citySlug ? current : { ...current, cart: { ...current.cart, citySlug } })),
      setUtmSource: (utmSource) =>
        update((current) => (current.cart.utmSource === utmSource ? current : { ...current, cart: { ...current.cart, utmSource } })),
      selectSlot: (slotId, rigId) => update((current) => ({ ...current, cart: { ...current.cart, slotId, rigId } })),
      ensureHold: () => {
        const current = demoRef.current
        const now = Date.now()
        if (ownHold(current, sid, now)) return null
        const items = cartItems(current.catalog, current.cart)
        if (!items.length) return 'Add a service first.'
        if (!current.cart.slotId) return 'Choose a start time.'
        const option = slotOpen(current, current.cart, sid)
        if (!option) {
          update((prev) => ({ ...prev, cart: { ...prev.cart, slotId: null, rigId: null } }))
          return 'That time was just taken. Choose another.'
        }
        const hold = draftBooking(current, option, sid, 'hold', now + current.scheduling.holdMinutes * 60_000)
        update((prev) => ({
          ...prev,
          cart: { ...prev.cart, rigId: option.rigId },
          bookings: [...prev.bookings, hold],
        }))
        return null
      },
      releaseHold: () => update((current) => releaseSession(current, sid, true)),
      fastForwardHold: () =>
        update((current) => ({
          ...current,
          bookings: current.bookings.map((booking) =>
            booking.sessionId === sid && (booking.status === 'hold' || booking.status === 'payment_pending')
              ? { ...booking, expiresAt: Date.now() + 1500 }
              : booking,
          ),
        })),
      beginBnpl: (method) =>
        update((current) => {
          const hold = ownHold(current, sid)
          if (!hold) return current
          return {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === hold.id
                ? {
                    ...booking,
                    status: 'payment_pending',
                    payMethod: method,
                    expiresAt: (booking.expiresAt ?? Date.now()) + current.scheduling.bnplGraceMinutes * 60_000,
                  }
                : booking,
            ),
          }
        }),
      openBnpl: (input) => {
        const error = validateGuest(demoRef.current, input)
        if (error) return error
        if (!ownHold(demoRef.current, sid)) return 'Your hold expired. Choose the time again.'
        update((current) => {
          const hold = ownHold(current, sid)
          if (!hold) return current
          return {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === hold.id
                ? {
                    ...booking,
                    status: 'payment_pending',
                    payMethod: input.payMethod,
                    expiresAt: (booking.expiresAt ?? Date.now()) + current.scheduling.bnplGraceMinutes * 60_000,
                  }
                : booking,
            ),
          }
        })
        return null
      },
      endBnpl: () => {
        const current = releaseSession(demoRef.current, sid, false)
        const previous = demoRef.current.bookings.find(
          (booking) => booking.sessionId === sid && (booking.status === 'hold' || booking.status === 'payment_pending'),
        )
        if (!previous) {
          update(() => current)
          return 'The hold is no longer active.'
        }
        const items = cartItems(current.catalog, { ...current.cart, slotId: previous.slotId, rigId: previous.rigId })
        const { date } = splitSlot(previous.slotId)
        const option = getAvailableStartTimes(date, items, current.cart.vehicle, scheduleOf(current, sid)).find(
          (entry) => entry.id === previous.slotId,
        )
        if (!option) {
          update(() => ({ ...current, cart: { ...current.cart, slotId: null, rigId: null } }))
          return 'That time was taken. Choose another.'
        }
        const cart = { ...current.cart, slotId: option.id, rigId: option.rigId }
        const hold = draftBooking(
          { ...current, cart },
          option,
          sid,
          'hold',
          Date.now() + current.scheduling.holdMinutes * 60_000,
        )
        update(() => ({ ...current, cart, bookings: [...current.bookings, hold] }))
        return null
      },
      approvePayment: (input, late) => {
        const result = confirmHold(demoRef.current, sid, input, late)
        if (!result.ok) return result
        update(() => result.demo)
        if (!result.refunded) {
          const total = result.demo.bookings.find((item) => item.id === result.id)?.total ?? 0
          track('booking_complete', { value: total, slot: input.payMethod })
        }
        return { ok: true, id: result.id, refunded: result.refunded }
      },
      placeBooking: (input) => {
        const result = confirmHold(demoRef.current, sid, input, false)
        if (!result.ok) return result
        update(() => result.demo)
        const total = result.demo.bookings.find((item) => item.id === result.id)?.total ?? 0
        track('booking_complete', { value: total })
        return { ok: true, id: result.id, refunded: false }
      },
      takeSlot: (slotId) => {
        const current = demoRef.current
        const items = cartItems(current.catalog, current.cart)
        const { date } = splitSlot(slotId)
        const option = getAvailableStartTimes(date, items, current.cart.vehicle, scheduleOf(current, sid)).find(
          (entry) => entry.id === slotId,
        )
        if (!option) {
          const next = listUpcoming(items, current.cart.vehicle, scheduleOf(current, sid), 1)[0]
          return next ? `That time was just taken — next available: ${formatSlot(next.id)}` : 'That time was just taken.'
        }
        const stolen = draftBooking(current, option, 'other', 'confirmed')
        stolen.name = 'Another customer'
        stolen.sessionId = 'other'
        stolen.expiresAt = undefined
        const nextDemo: DemoState = {
          ...current,
          bookings: current.bookings
            .map((booking) =>
              booking.sessionId === sid && booking.slotId === slotId && (booking.status === 'hold' || booking.status === 'payment_pending')
                ? { ...booking, status: 'released' as const }
                : booking,
            )
            .concat(stolen),
          cart: current.cart.slotId === slotId ? { ...current.cart, slotId: null, rigId: null } : current.cart,
        }
        update(() => nextDemo)
        const upcoming = listUpcoming(items, current.cart.vehicle, scheduleOf(nextDemo, sid), 1)[0]
        return upcoming
          ? `That time was just taken — next available: ${formatSlot(upcoming.id)}`
          : 'That time was just taken.'
      },
      holdForMove: (bookingId, slotId) => {
        const current = demoRef.current
        const booking = current.bookings.find((item) => item.id === bookingId && item.status === 'confirmed')
        if (!booking) return 'Booking not found.'
        const items = runtimesFor(current, booking)
        const { date } = splitSlot(slotId)
        const option = getAvailableStartTimes(date, items, booking.vehicle, scheduleOf(current, sid, [bookingId])).find(
          (entry) => entry.id === slotId,
        )
        if (!option) return 'That time is not open.'
        const hold: Booking = {
          ...booking,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          slotId: option.id,
          rigId: option.rigId,
          start: new Date(option.start).toISOString(),
          end: new Date(option.end).toISOString(),
          status: 'hold',
          expiresAt: Date.now() + current.scheduling.holdMinutes * 60_000,
          sessionId: sid,
          finishedAt: undefined,
          reviewScheduledAt: undefined,
          reviewSentAt: undefined,
        }
        update((prev) => ({
          ...prev,
          bookings: prev.bookings
            .map((item) =>
              item.sessionId === sid && item.id !== bookingId && (item.status === 'hold' || item.status === 'payment_pending')
                ? { ...item, status: 'released' as const }
                : item,
            )
            .concat(hold),
        }))
        return null
      },
      reschedule: (id, slotId) => {
        const current = demoRef.current
        const hold = current.bookings.find(
          (item) =>
            item.sessionId === sid &&
            item.slotId === slotId &&
            item.status === 'hold' &&
            (item.expiresAt ?? 0) > Date.now(),
        )
        if (!hold) return 'Hold the new time first. It stays yours for 10 minutes.'
        const booking = current.bookings.find((item) => item.id === id && item.status === 'confirmed')
        if (!booking) return 'Booking not found.'
        update((prev) => ({
          ...prev,
          bookings: prev.bookings
            .map((item) =>
              item.id === id
                ? { ...item, slotId: hold.slotId, rigId: hold.rigId, start: hold.start, end: hold.end }
                : item,
            )
            .map((item) =>
              item.sessionId === sid && (item.status === 'hold' || item.status === 'payment_pending')
                ? { ...item, status: 'released' as const }
                : item,
            ),
        }))
        track('booking_reschedule', { slot: slotId })
        return null
      },
      finishJob: (id) =>
        update((current) => {
          const finishedAt = new Date().toISOString()
          const reviewScheduledAt = new Date(
            Date.now() + current.catalog.settings.reviewDelayMinutes * 60_000,
          ).toISOString()
          return {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === id ? { ...booking, finishedAt, reviewScheduledAt } : booking,
            ),
          }
        }),
      sendReview: (id) =>
        update((current) => ({
          ...current,
          bookings: current.bookings.map((booking) =>
            booking.id === id ? { ...booking, reviewSentAt: new Date().toISOString() } : booking,
          ),
        })),
      setClubActive: (active) => update((current) => ({ ...current, club: { active } })),
      updateCustomer: (id, patch) =>
        update((current) => ({
          ...current,
          customers: current.customers.map((customer) => (customer.id === id ? { ...customer, ...patch, id } : customer)),
        })),
      anonymizeCustomer: (id) =>
        update((current) => ({
          ...current,
          customers: current.customers.map((customer) =>
            customer.id === id ? { ...customer, name: '', phone: '', email: '', anonymized: true } : customer,
          ),
          bookings: current.bookings.map((booking) =>
            booking.customerId === id ? { ...booking, name: '', phone: '', email: '' } : booking,
          ),
        })),
    }
  }, [demo, quote, sid])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store missing')
  return store
}
