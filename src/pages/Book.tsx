import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { DiamondNudge } from '../components/Nudge'
import { SlotGrid } from '../components/SlotGrid'
import { formatMoney } from '../lib/format'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'
import { VEHICLES } from '../types'
import { HoldClock } from './HoldClock'

export function Book() {
  const {
    catalog,
    cart,
    quote,
    holds,
    sessionId,
    setVehicle,
    togglePackage,
    toggleSingle,
    setCouponCode,
    setReferralCode,
    holdSlot,
  } = useStore()
  const [error, setError] = useState('')
  usePage('Book a window', 'Choose a vehicle, a service, and an 8:00 AM, 1:00 PM, or 5:00 PM window.')

  const ownHold = holds.find((hold) => hold.slotId === cart.slotId && hold.sessionId === sessionId)
  const ready = quote.count > 0 && Boolean(ownHold)

  return (
    <div className="wrap page-pad book-page">
      <div className="section-head">
        <p className="kicker">Booking</p>
        <h1>Vehicle, menu, and a window.</h1>
        <p>
          Windows are 8:00 AM, 1:00 PM, and 5:00 PM. A travel buffer holds the next window after each job. A checkout
          hold lasts 10 minutes.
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
            {catalog.packages.map((item) => (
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
            {catalog.singles.map((item) => (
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
          <div className="legend">
            <span>Open</span>
            <span>Booked</span>
            <span>Buffer</span>
            <span>Held</span>
            <span>Cutoff</span>
          </div>
          {quote.blocksEvening && (
            <p className="caution">Paint correction cannot start at 5:00 PM. That window stays closed for this visit.</p>
          )}
          {error && <p className="caution">{error}</p>}
          <SlotGrid
            selectedId={cart.slotId}
            blocksEvening={quote.blocksEvening}
            onPick={(slotId) => {
              const message = holdSlot(slotId)
              setError(message ?? '')
            }}
          />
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
          {ownHold && cart.slotId && (
            <p className="fine">
              {formatSlot(cart.slotId)} · <HoldClock expiresAt={ownHold.expiresAt} />
            </p>
          )}
          <p className="fine">No card fee. 100% due at checkout.</p>
          {ready ? (
            <Link className="btn btn-gold" to="/checkout">
              Continue
            </Link>
          ) : (
            <button type="button" className="btn btn-gold" disabled>
              {quote.count === 0 ? 'Add a service' : 'Choose a window'}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
