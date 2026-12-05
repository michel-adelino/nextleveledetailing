import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { createContext, useContext } from 'react'
import type { Booking, Cart, Catalog, ClubState, GuestInput, Hold, Quote, VehicleSize } from '../types'
import { computeQuote, cartItems } from '../lib/pricing'
import { evaluateSlots } from '../lib/slots'
import {
  EMPTY_CART,
  KEYS,
  freshCatalog,
  loadBookings,
  loadCart,
  loadCatalog,
  loadClub,
  loadHolds,
  sessionId,
  writeJson,
} from '../lib/storage'
import { track } from '../lib/track'

const HOLD_MS = 10 * 60 * 1000

type Store = {
  catalog: Catalog
  cart: Cart
  bookings: Booking[]
  holds: Hold[]
  club: ClubState
  sessionId: string
  quote: Quote
  updateCatalog: (next: Catalog) => void
  resetCatalog: () => Catalog
  setVehicle: (vehicle: VehicleSize) => void
  togglePackage: (id: string) => void
  toggleSingle: (id: string) => void
  setCouponCode: (code: string) => void
  setReferralCode: (code: string) => void
  applyDiamond: () => void
  holdSlot: (slotId: string, opts?: { ignoreBookingId?: string; blocksEvening?: boolean }) => string | null
  clearSlot: () => void
  placeBooking: (input: GuestInput) => { ok: true; id: string } | { ok: false; error: string }
  reschedule: (id: string, slotId: string) => string | null
  markKeysReturned: (id: string) => void
  setClubActive: (active: boolean) => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog>(() => loadCatalog())
  const [cart, setCart] = useState<Cart>(() => loadCart())
  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings())
  const [holds, setHolds] = useState<Hold[]>(() => loadHolds())
  const [club, setClub] = useState<ClubState>(() => loadClub())
  const [sid] = useState(() => sessionId())
  const quote = useMemo(() => computeQuote(catalog, cart), [catalog, cart])

  useEffect(() => {
    writeJson(KEYS.cart, cart)
  }, [cart])

  useEffect(() => {
    writeJson(KEYS.bookings, bookings)
  }, [bookings])

  useEffect(() => {
    writeJson(KEYS.holds, holds)
  }, [holds])

  useEffect(() => {
    writeJson(KEYS.club, club)
  }, [club])

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHolds((prev) => {
        const live = prev.filter((hold) => hold.expiresAt > Date.now())
        return live.length === prev.length ? prev : live
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!cart.slotId) return
    const live = holds.some(
      (hold) => hold.slotId === cart.slotId && hold.sessionId === sid && hold.expiresAt > Date.now(),
    )
    if (!live) setCart((current) => (current.slotId ? { ...current, slotId: null } : current))
  }, [holds, cart.slotId, sid])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEYS.holds) setHolds(loadHolds())
      if (event.key === KEYS.bookings) setBookings(loadBookings())
      if (event.key === KEYS.catalog) setCatalog(loadCatalog())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo<Store>(() => {
    const writeCart = (recipe: (current: Cart) => Cart) => {
      setCart((current) => {
        const next = recipe(current)
        const blocked =
          Boolean(next.slotId?.endsWith('|17:00')) &&
          cartItems(catalog, next).some((item) => item.blocksEvening)
        if (!blocked) return next
        queueMicrotask(() => {
          setHolds((prev) => prev.filter((hold) => hold.sessionId !== sid))
        })
        return { ...next, slotId: null }
      })
    }

    const updateCatalog = (next: Catalog) => {
      const clean = { ...next, version: 1 as const }
      writeJson(KEYS.catalog, clean)
      setCatalog(clean)
    }

    const resetCatalog = () => {
      const fresh = freshCatalog()
      localStorage.removeItem(KEYS.catalog)
      setCatalog(fresh)
      return fresh
    }

    const holdSlot = (nextSlot: string, opts?: { ignoreBookingId?: string; blocksEvening?: boolean }) => {
      if (!cartItems(catalog, cart).length && !opts?.ignoreBookingId) {
        return 'Add a service before choosing a time.'
      }
      const status = evaluateSlots({
        now: Date.now(),
        bookings,
        holds,
        sessionId: sid,
        blocksEvening: opts?.blocksEvening ?? quote.blocksEvening,
        ignoreBookingId: opts?.ignoreBookingId,
        selectedId: nextSlot,
      }).find((slot) => slot.id === nextSlot)?.status
      if (status === 'past') return 'That window has already passed.'
      if (status === 'booked') return 'That window is already booked.'
      if (status === 'held') return 'Another checkout is holding that window.'
      if (status === 'buffer') return 'That window is reserved as a travel buffer.'
      if (status === 'cutoff') return 'Paint correction cannot start at 5:00 PM.'
      if (status !== 'open' && status !== 'selected') return 'That window is not open.'
      const nextHolds = holds.filter((hold) => hold.expiresAt > Date.now() && hold.sessionId !== sid)
      nextHolds.push({ slotId: nextSlot, sessionId: sid, expiresAt: Date.now() + HOLD_MS })
      setHolds(nextHolds)
      if (!opts?.ignoreBookingId) writeCart((current) => ({ ...current, slotId: nextSlot }))
      return null
    }

    const clearSlot = () => {
      setHolds((prev) => prev.filter((hold) => hold.sessionId !== sid))
      writeCart((current) => ({ ...current, slotId: null }))
    }

    const placeBooking = (input: GuestInput): { ok: true; id: string } | { ok: false; error: string } => {
      const items = cartItems(catalog, cart)
      const chosen = cart.slotId
      if (!items.length) return { ok: false, error: 'Add a service first.' }
      if (!chosen) return { ok: false, error: 'Choose a time window.' }
      const hold = holds.find(
        (item) => item.slotId === chosen && item.sessionId === sid && item.expiresAt > Date.now(),
      )
      if (!hold) return { ok: false, error: 'Your 10-minute hold expired. Choose the window again.' }
      if (!input.name.trim() || !input.address.trim()) return { ok: false, error: 'Name and address are required.' }
      if (input.phone.replace(/\D/g, '').length < 10) return { ok: false, error: 'Enter a phone number we can text.' }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
        return { ok: false, error: 'Enter an email for the confirmation.' }
      }
      if (!catalog.areas.some((area) => area.name === input.city)) {
        return {
          ok: false,
          error: 'Online booking covers the core corridor. Call or text for extended-area and high-ticket scheduling.',
        }
      }
      if (!input.waiverWalk || !input.waiverRoof || !input.waiverVideo) {
        return { ok: false, error: 'The walk-around, roof rule, and video terms are required.' }
      }
      const taken = bookings.some((booking) => booking.slotId === chosen)
      if (taken) return { ok: false, error: 'That window was just booked. Choose another.' }
      const pack = items.find((item) => item.kind === 'package')
      const id = crypto.randomUUID()
      const booking: Booking = {
        id,
        createdAt: new Date().toISOString(),
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        address: input.address.trim(),
        city: input.city,
        vehicle: cart.vehicle,
        vehicleNote: input.vehicleNote.trim(),
        packageId: pack?.id ?? null,
        packageTitle: pack?.title ?? null,
        singles: items
          .filter((item) => item.kind === 'single')
          .map((item) => ({ id: item.id, title: item.title, price: item.prices[cart.vehicle] })),
        couponCode: cart.couponCode.trim(),
        referralCode: quote.discountLabel === 'Neighbor referral' ? cart.referralCode.trim() : '',
        discountLabel: quote.discountLabel,
        lines: quote.lines,
        subtotal: quote.subtotal,
        discount: quote.discount,
        total: quote.total,
        payMethod: input.payMethod,
        slotId: chosen,
        durationMin: quote.minutes,
        blocksEvening: quote.blocksEvening,
      }
      setBookings((prev) => [...prev, booking])
      setHolds((prev) => prev.filter((item) => item.sessionId !== sid))
      setCart({ ...EMPTY_CART, vehicle: cart.vehicle })
      track('booking_complete', { value: quote.total, slot: chosen })
      return { ok: true, id }
    }

    const reschedule = (id: string, nextSlot: string) => {
      const booking = bookings.find((item) => item.id === id && !item.internal)
      if (!booking) return 'Booking not found.'
      const hold = holds.find(
        (item) => item.slotId === nextSlot && item.sessionId === sid && item.expiresAt > Date.now(),
      )
      if (!hold) return 'Hold the new window first. It stays yours for 10 minutes.'
      const status = evaluateSlots({
        now: Date.now(),
        bookings,
        holds,
        sessionId: sid,
        blocksEvening: booking.blocksEvening,
        ignoreBookingId: id,
        selectedId: nextSlot,
      }).find((slot) => slot.id === nextSlot)?.status
      if (status === 'booked' || status === 'held' || status === 'buffer' || status === 'cutoff' || status === 'past') {
        return 'That window is not open.'
      }
      setBookings((prev) => prev.map((item) => (item.id === id ? { ...item, slotId: nextSlot } : item)))
      setHolds((prev) => prev.filter((item) => item.sessionId !== sid))
      track('booking_reschedule', { slot: nextSlot })
      return null
    }

    return {
      catalog,
      cart,
      bookings,
      holds,
      club,
      sessionId: sid,
      quote,
      updateCatalog,
      resetCatalog,
      setVehicle: (vehicle) => writeCart((current) => ({ ...current, vehicle })),
      togglePackage: (id) =>
        writeCart((current) => ({ ...current, packageId: current.packageId === id ? null : id })),
      toggleSingle: (id) =>
        writeCart((current) => ({
          ...current,
          singleIds: current.singleIds.includes(id)
            ? current.singleIds.filter((item) => item !== id)
            : [...current.singleIds, id],
        })),
      setCouponCode: (code) => writeCart((current) => ({ ...current, couponCode: code })),
      setReferralCode: (code) => writeCart((current) => ({ ...current, referralCode: code })),
      applyDiamond: () => writeCart((current) => ({ ...current, packageId: 'diamond', singleIds: [] })),
      holdSlot,
      clearSlot,
      placeBooking,
      reschedule,
      markKeysReturned: (id) =>
        setBookings((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, keysReturnedAt: new Date().toISOString() } : item,
          ),
        ),
      setClubActive: (active) => setClub({ active }),
    }
  }, [bookings, cart, catalog, club, holds, quote, sid])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('Store missing')
  return store
}
