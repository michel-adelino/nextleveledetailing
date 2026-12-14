import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FourPay } from '../components/FourPay'
import { usePage } from '../components/Meta'
import { DiamondNudge } from '../components/Nudge'
import { SlotGrid } from '../components/SlotGrid'
import { formatClockTime, formatHm, formatMoney } from '../lib/format'
import { cartItems, isLive } from '../lib/pricing'
import { atClock, visitMinutes } from '../lib/scheduling'
import { formatSlot, splitSlot } from '../lib/slots'
import { useStore } from '../state/store'
import { VEHICLES } from '../types'

export function Book() {
  const {
    catalog,
    cart,
    quote,
    scheduling,
    setVehicle,
    togglePackage,
    toggleSingle,
    setCouponCode,
    setReferralCode,
    selectSlot,
    setCitySlug,
    setUtmSource,
    takeSlot,
  } = useStore()
  const [params] = useSearchParams()
  const [error, setError] = useState('')
  usePage('Book a start time', 'Choose a vehicle, a service, and an open start time.')

  useEffect(() => {
    const city = params.get('city')
    const utm = params.get('utm_source')
    if (city && city !== cart.citySlug) setCitySlug(city)
    if (utm && utm !== cart.utmSource) setUtmSource(utm)
    if (params.get('expired')) setError('Your hold expired. That time was released. Choose another start time.')
    if (params.get('taken')) setError('That time was taken. Choose another start time.')
  }, [params, cart.citySlug, cart.utmSource, setCitySlug, setUtmSource])

  const items = cartItems(catalog, cart)
  const visit = items.length ? visitMinutes(items, cart.vehicle, scheduling) : 0
  const selected = cart.slotId ? splitSlot(cart.slotId) : null
  const finish = selected?.date && selected.time ? atClock(selected.date, selected.time) + visit * 60_000 : 0
  const ready = quote.count > 0 && Boolean(cart.slotId)
  const packages = catalog.packages.filter(isLive)
  const singles = catalog.singles.filter(isLive)

  return (
    <div className="wrap page-pad book-page">
      <div className="section-head">
        <p className="kicker">Booking</p>
        <h1>Vehicle, menu, and a start time.</h1>
        <p>
          Start times run every {scheduling.startTimeStepMinutes} minutes. Setup is included in the finish time, and a
          travel buffer keeps the next job from overlapping.
        </p>
      </div>
      <div className="book-layout">
        <div className="book-main">
          <div className="vehicle-chips" role="group" aria-label="Vehicle size">
            {VEHICLES.map((vehicle) => (
              <button
                key={vehicle.id}
                type="button"
                className={cart.vehicle === vehicle.id ? 'chip is-on' : 'chip'}
                aria-pressed={cart.vehicle === vehicle.id}
                onClick={() => setVehicle(vehicle.id)}
              >
                {vehicle.label}
              </button>
            ))}
          </div>
          <div className="pick-list">
            {packages.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cart.packageId === item.id ? 'pick is-on' : 'pick'}
                onClick={() => togglePackage(item.id)}
              >
                <span>{item.title}</span>
                <span className="money">{formatMoney(item.prices[cart.vehicle])}</span>
              </button>
            ))}
            {singles.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cart.singleIds.includes(item.id) ? 'pick is-on' : 'pick'}
                onClick={() => toggleSingle(item.id)}
              >
                <span>{item.title}</span>
                <span className="money">{formatMoney(item.prices[cart.vehicle])}</span>
              </button>
            ))}
          </div>
          <DiamondNudge />
          <div className="coupon-row">
            <label className="field">
              <span>Coupon</span>
              <input
                value={cart.couponCode}
                onChange={(event) => setCouponCode(event.target.value)}
                placeholder="WESTSIDE"
                autoComplete="off"
              />
            </label>
            <label className="field">
              <span>Neighbor code</span>
              <input
                value={cart.referralCode}
                onChange={(event) => setReferralCode(event.target.value)}
                placeholder="NEIGHBOR"
                autoComplete="off"
              />
            </label>
          </div>
          {quote.couponMessage && <p className="caution">{quote.couponMessage}</p>}
          {visit > 0 && (
            <p className="nums">
              Estimated duration: {formatHm(visit)}
              {finish > 0 ? ` · finishes ~${formatClockTime(finish)}` : ''}
            </p>
          )}
          <p className="fine">Long visits only list start times that finish by {scheduling.latestFinishTime}.</p>
          <ul className="reviews compact">
            {catalog.reviews.slice(0, 2).map((review) => (
              <li key={review.name}>
                <p>{review.text}</p>
                <p className="fine">
                  {review.name} · {review.area}
                </p>
              </li>
            ))}
          </ul>
          {error && <p className="caution">{error}</p>}
          <SlotGrid
            selectedId={cart.slotId}
            items={items}
            vehicle={cart.vehicle}
            onPick={(slotId, rigId) => {
              selectSlot(slotId, rigId)
              setError('')
            }}
          />
          {cart.slotId && (
            <p>
              <button
                type="button"
                className="text-btn"
                onClick={() => setError(takeSlot(cart.slotId || ''))}
              >
                Simulate another customer booking this time
              </button>
              <span className="fine"> Demo: simulated</span>
            </p>
          )}
        </div>
        <aside className="totalizer">
          <div className="desk-only">
            {quote.lines.map((line) => (
              <p key={line.id} className="line">
                <span>{line.title}</span>
                <span className="money">{formatMoney(line.amount)}</span>
              </p>
            ))}
            {quote.discount > 0 && (
              <p className="line">
                <span>{quote.discountLabel}</span>
                <span className="money">−{formatMoney(quote.discount)}</span>
              </p>
            )}
          </div>
          <p className="totals">
            <span>{quote.count} selected</span>
            <strong className="money">{formatMoney(quote.total)}</strong>
          </p>
          <FourPay total={quote.total} />
          {cart.slotId && <p className="fine">{formatSlot(cart.slotId)}</p>}
          <p className="fine">No card fee. You pay the menu price.</p>
          {ready ? (
            <Link className="btn btn-gold" to="/checkout">
              Continue
            </Link>
          ) : (
            <button type="button" className="btn btn-gold" disabled>
              {quote.count === 0 ? 'Add a service' : 'Choose a start time'}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
