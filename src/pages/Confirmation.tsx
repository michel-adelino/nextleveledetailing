import { Link, useParams } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { downloadIcs } from '../lib/ics'
import { formatClockTime, formatMoney, payLabel, vehicleLabel } from '../lib/format'
import { cartItems } from '../lib/pricing'
import { listUpcoming } from '../lib/scheduling'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'

export function Confirmation() {
  const { id } = useParams()
  const { bookings, catalog, cart, rigs, scheduling, sessionId } = useStore()
  const booking = bookings.find((item) => item.id === id && item.status !== 'hold' && item.status !== 'payment_pending')
  usePage(
    booking?.status === 'refunded' ? 'Refund issued' : 'Booking confirmed',
    booking?.status === 'refunded' ? 'The time was no longer open, so the visit was refunded.' : 'Your start time is reserved.',
  )

  if (!booking) {
    return (
      <div className="wrap page-pad narrow">
        <h1>That booking is not in this browser.</h1>
        <Link to="/book" className="btn btn-gold">
          Book a start time
        </Link>
      </div>
    )
  }

  if (booking.status === 'refunded') {
    const items = cartItems(catalog, { ...cart, packageId: booking.packageId, singleIds: booking.singles.map((item) => item.id), vehicle: booking.vehicle })
    const nearest = listUpcoming(items.length ? items : bookingRuntime(catalog, booking), booking.vehicle, {
      now: Date.now(),
      settings: scheduling,
      rigs,
      bookings,
      ignoreBookingIds: bookings
        .filter((item) => item.sessionId === sessionId && (item.status === 'hold' || item.status === 'payment_pending'))
        .map((item) => item.id),
    }, 3)
    return (
      <div className="wrap page-pad narrow">
        <p className="kicker">Demo: simulated</p>
        <h1>Automatic full refund issued.</h1>
        <p>That approval landed after the time was taken. The menu price is refunded in full, and the nearest open times are below.</p>
        <ul className="link-list">
          {nearest.map((option) => (
            <li key={option.id}>
              <Link to="/book">{formatSlot(option.id)}</Link>
            </li>
          ))}
        </ul>
        {!nearest.length && <p className="fine">No other start times are open in the booking window.</p>}
        <Link className="btn btn-gold" to="/book">
          Choose another time
        </Link>
      </div>
    )
  }

  const pack = catalog.packages.find((item) => item.id === booking.packageId)
  const unlocked = pack && ['gold', 'platinum', 'diamond'].includes(pack.tier ?? '')
  const sent = Boolean(booking.reviewSentAt)
  const scheduled = booking.reviewScheduledAt ? formatClockTime(booking.reviewScheduledAt) : ''

  return (
    <div className="wrap page-pad narrow">
      <p className="kicker">Confirmed</p>
      <h1>You’re on the calendar.</h1>
      <p>
        {formatSlot(booking.slotId)} · {booking.city}
      </p>
      <ul className="receipt">
        {booking.lines.map((line) => (
          <li key={line.title}>
            <span>{line.title}</span>
            <span className="money">{formatMoney(line.amount)}</span>
          </li>
        ))}
        {booking.discount > 0 && (
          <li>
            <span>{booking.discountLabel}</span>
            <span className="money">−{formatMoney(booking.discount)}</span>
          </li>
        )}
        <li className="due">
          <span>{payLabel(booking.payMethod)}</span>
          <span className="money">{formatMoney(booking.total)}</span>
        </li>
      </ul>
      <p className="fine">Demo: simulated payment. Nothing was charged.</p>
      <p>
        {booking.name} · {vehicleLabel(booking.vehicle)}
        {booking.vehicleNote ? ` · ${booking.vehicleNote}` : ''}
      </p>
      <p>{booking.address}</p>
      <div className="hero-actions">
        <button type="button" className="btn btn-gold" onClick={() => downloadIcs(booking)}>
          Calendar invite
        </button>
        <Link className="btn btn-line" to={`/reschedule/${booking.id}`}>
          Reschedule
        </Link>
      </div>
      {unlocked && (
        <aside className="nudge">
          <p className="kicker">Maintenance Club</p>
          <p>This visit unlocks Gold-level treatment at the Silver price next time.</p>
          <Link to="/club" className="btn btn-line">
            See the club
          </Link>
        </aside>
      )}
      {booking.finishedAt && (
        <section className="review-block">
          <h2>After the keys are back</h2>
          <p className="fine">
            {sent
              ? 'Review request sent. Demo: simulated.'
              : `Review request scheduled for ${scheduled} (SMS + email). Demo: simulated.`}
          </p>
          <article className="letter">
            <p className="kicker">Review request</p>
            <p>{catalog.settings.reviewMessage}</p>
            <a className="btn btn-ghost" href={catalog.settings.googleReviewUrl} target="_blank" rel="noreferrer">
              Google review
            </a>
          </article>
        </section>
      )}
    </div>
  )
}

function bookingRuntime(
  catalog: { packages: { id: string; runtimeMinutes: { coupe: number; mid: number; full: number } }[]; singles: { id: string; runtimeMinutes: { coupe: number; mid: number; full: number } }[] },
  booking: { packageId: string | null; singles: { id: string }[] },
) {
  const all = [...catalog.packages, ...catalog.singles]
  const ids = [booking.packageId, ...booking.singles.map((item) => item.id)].filter((item): item is string => Boolean(item))
  return all.filter((item) => ids.includes(item.id))
}
