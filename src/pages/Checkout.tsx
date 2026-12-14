import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FourPay } from '../components/FourPay'
import { usePage } from '../components/Meta'
import { formatMoney, payLabel, telHref } from '../lib/format'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'
import type { PayMethod } from '../types'
import { HoldClock } from './HoldClock'

const METHODS: PayMethod[] = ['card', 'apple', 'google', 'affirm', 'afterpay', 'klarna', 'zip']
const BNPL: PayMethod[] = ['affirm', 'afterpay', 'klarna', 'zip']

export function Checkout() {
  const {
    catalog,
    cart,
    quote,
    bookings,
    sessionId,
    ensureHold,
    releaseHold,
    fastForwardHold,
    openBnpl,
    endBnpl,
    approvePayment,
    placeBooking,
    setVehicle,
  } = useStore()
  const navigate = useNavigate()
  const lock = useRef(false)
  const started = useRef(false)
  const heldOnce = useRef(false)
  const settled = useRef(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [lender, setLender] = useState(false)
  const [late, setLate] = useState(false)
  const preset = catalog.areas.find((area) => area.slug === cart.citySlug)?.name ?? ''
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: preset,
    vehicleNote: '',
    payMethod: 'card' as PayMethod,
    waiverWalk: false,
    waiverRoof: false,
    waiverVideo: false,
  })
  usePage('Checkout', 'Pay the visit in full. No card fee is added.')

  useEffect(() => {
    if (started.current) return
    started.current = true
    const message = ensureHold()
    if (message) setError(message)
    setReady(true)
  }, [ensureHold])

  const ownHold = bookings.find(
    (booking) =>
      booking.sessionId === sessionId &&
      booking.slotId === cart.slotId &&
      (booking.status === 'hold' || booking.status === 'payment_pending') &&
      (booking.expiresAt ?? 0) > Date.now(),
  )

  if (ownHold) heldOnce.current = true

  useEffect(() => {
    if (!ready || !heldOnce.current || ownHold || settled.current) return
    navigate('/book?expired=1')
  }, [ready, ownHold, navigate])

  function expire() {
    if (lock.current) return
    lock.current = true
    releaseHold()
    navigate('/book?expired=1')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current) return
    if (BNPL.includes(form.payMethod)) {
      const message = openBnpl(form)
      if (message) {
        setError(message)
        return
      }
      setError('')
      setLender(true)
      return
    }
    lock.current = true
    settled.current = true
    const result = placeBooking(form)
    if (!result.ok) {
      lock.current = false
      settled.current = false
      setError(result.error)
      return
    }
    navigate(`/confirmation/${result.id}`)
  }

  function finishLender(kind: 'approve' | 'stop') {
    if (kind === 'stop') {
      const message = endBnpl()
      setLender(false)
      if (message) {
        navigate('/book?taken=1')
        return
      }
      setError('That pay-over-time request was closed. You can choose another method.')
      return
    }
    if (lock.current) return
    lock.current = true
    settled.current = true
    const result = approvePayment(form, late)
    if (!result.ok) {
      lock.current = false
      settled.current = false
      setLender(false)
      setError(result.error)
      return
    }
    navigate(`/confirmation/${result.id}`)
  }

  if (!ready) {
    return (
      <div className="wrap page-pad narrow">
        <h1>Holding that time.</h1>
      </div>
    )
  }

  if (quote.count === 0 || !cart.slotId || !ownHold) {
    return (
      <div className="wrap page-pad narrow">
        <h1>The hold is not active.</h1>
        <p>{error || 'Choose a service and an open start time. The time stays yours for 10 minutes.'}</p>
        <Link className="btn btn-gold" to="/book">
          Return to booking
        </Link>
      </div>
    )
  }

  return (
    <div className="wrap page-pad narrow">
      <p className="kicker">Checkout</p>
      <h1>Due in full today.</h1>
      <p>
        {formatSlot(cart.slotId)} · <HoldClock expiresAt={ownHold.expiresAt ?? 0} onExpire={expire} />
      </p>
      <ul className="receipt">
        {quote.lines.map((line) => (
          <li key={line.id}>
            <span>{line.title}</span>
            <span className="money">{formatMoney(line.amount)}</span>
          </li>
        ))}
        {quote.discount > 0 && (
          <li>
            <span>{quote.discountLabel}</span>
            <span className="money">−{formatMoney(quote.discount)}</span>
          </li>
        )}
        <li className="due">
          <span>Total</span>
          <span className="money">{formatMoney(quote.total)}</span>
        </li>
      </ul>
      <FourPay total={quote.total} />
      <p className="fine">100% of the menu price is due upfront. No card fee and no convenience fee is added.</p>
      <form onSubmit={submit}>
        <label className="field">
          <span>Name</span>
          <input
            required
            autoComplete="name"
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Phone</span>
          <input
            required
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Address</span>
          <input
            required
            autoComplete="street-address"
            value={form.address}
            onChange={(event) => setForm({ ...form, address: event.target.value })}
          />
        </label>
        <label className="field">
          <span>City</span>
          <select required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })}>
            <option value="">Select a city</option>
            {catalog.areas
              .filter((area) => area.active !== false)
              .map((area) => (
                <option key={area.slug} value={area.name}>
                  {area.name}
                </option>
              ))}
            <option value="extended">Outside the corridor</option>
          </select>
        </label>
        {form.city === 'extended' && (
          <p className="caution">
            Extended and high-ticket work is by phone or text.{' '}
            <a href={telHref(catalog.settings.phone)}>{catalog.settings.phoneDisplay}</a>
          </p>
        )}
        <label className="field">
          <span>Vehicle size</span>
          <select value={cart.vehicle} onChange={(event) => setVehicle(event.target.value as typeof cart.vehicle)}>
            <option value="coupe">Coupe / Sedan</option>
            <option value="mid">Mid-Size SUV / Crossover</option>
            <option value="full">Full-Size SUV / Truck / Van</option>
          </select>
        </label>
        <label className="field">
          <span>Year, make, model, color</span>
          <input
            value={form.vehicleNote}
            onChange={(event) => setForm({ ...form, vehicleNote: event.target.value })}
          />
        </label>
        <fieldset className="choices">
          <legend>Payment</legend>
          <p className="fine">Demo: simulated</p>
          {METHODS.map((method) => (
            <label key={method} className="choice">
              <input
                type="radio"
                name="pay"
                checked={form.payMethod === method}
                onChange={() => setForm({ ...form, payMethod: method })}
              />
              <span>{payLabel(method)}</span>
            </label>
          ))}
        </fieldset>
        <p className="fine">
          This demo does not collect or store a card number, and nothing is charged. A live checkout would take the
          full amount through Stripe.
        </p>
        <label className="check">
          <input
            type="checkbox"
            checked={form.waiverWalk}
            onChange={(event) => setForm({ ...form, waiverWalk: event.target.checked })}
          />
          <span>I agree to an arrival walk-around of the vehicle’s condition, and to a digital sign-off if I add an upgrade on site.</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.waiverRoof}
            onChange={(event) => setForm({ ...form, waiverRoof: event.target.checked })}
          />
          <span>I understand Next Level never works on the roof (“sky”) of a car.</span>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.waiverVideo}
            onChange={(event) => setForm({ ...form, waiverVideo: event.target.checked })}
          />
          <span>
            I understand the job is video-recorded for insurance and for work-only social media. Addresses, house
            numbers, license plates, faces, and people are blurred or cut out.
          </span>
        </label>
        {error && <p className="caution">{error}</p>}
        <button type="submit" className="btn btn-gold" disabled={form.city === 'extended'}>
          {BNPL.includes(form.payMethod) ? `Continue with ${payLabel(form.payMethod)}` : 'Place booking'} ·{' '}
          <span className="money">{formatMoney(quote.total)}</span>
        </button>
        <button type="button" className="text-btn" onClick={fastForwardHold}>
          Demo: simulated · fast-forward hold
        </button>
      </form>
      {lender && (
        <div className="overlay center">
          <div className="sheet lender" role="dialog" aria-modal="true" aria-labelledby="lender-title">
            <div className="sheet-body">
              <p className="kicker">Demo: simulated</p>
              <h2 id="lender-title">Demo: simulated {payLabel(form.payMethod)}</h2>
              <FourPay total={quote.total} />
              <p>
                Menu total <span className="money">{formatMoney(quote.total)}</span>. No surcharge is added.
              </p>
              <p className="fine">
                <HoldClock expiresAt={ownHold.expiresAt ?? 0} onExpire={expire} />
              </p>
              <label className="check">
                <input type="checkbox" checked={late} onChange={(event) => setLate(event.target.checked)} />
                <span>Simulate late approval after the time was taken</span>
              </label>
              <button type="button" className="btn btn-gold" onClick={() => finishLender('approve')}>
                Approve
              </button>
              <button type="button" className="btn btn-line" onClick={() => finishLender('stop')}>
                Decline
              </button>
              <button type="button" className="text-btn" onClick={() => finishLender('stop')}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
