import { Link, useParams } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { downloadIcs } from '../lib/ics'
import { formatMoney, payLabel, vehicleLabel } from '../lib/format'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'

export function Confirmation() {
  const { id } = useParams()
  const { bookings, catalog, markKeysReturned } = useStore()
  const booking = bookings.find((item) => item.id === id && !item.internal)
  usePage('Booking confirmed', 'Your window is reserved.')

  if (!booking) {
    return (
      <div className="wrap page-pad narrow">
        <h1>That booking is not in this browser.</h1>
        <Link to="/book" className="btn btn-gold">
          Book a window
        </Link>
      </div>
    )
  }

  const pack = catalog.packages.find((item) => item.id === booking.packageId)
  const unlocked = pack && ['gold', 'platinum', 'diamond'].includes(pack.tier ?? '')
  const google = catalog.socials.find((item) => item.id === 'gbp')?.href
  const yelp = catalog.socials.find((item) => item.id === 'yelp')?.href
  const returned = Boolean(booking.keysReturnedAt)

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
      <section className="review-block">
        <h2>After the keys are back</h2>
        <p className="fine">
          The review note goes out within 30 minutes of the handoff. It is not incentivized. This button stands in for
          that moment.
        </p>
        {!returned ? (
          <button type="button" className="btn btn-line" onClick={() => markKeysReturned(booking.id)}>
            Keys returned
          </button>
        ) : (
          <article className="letter">
            <p className="kicker">Review request</p>
            <p>Subject: How did the car look?</p>
            <p>
              The keys are back. If you have a minute, a public review helps other owners on the corridor. There is no
              discount and no gift for reviewing.
            </p>
            <div className="hero-actions">
              {google && (
                <a className="btn btn-ghost" href={google} target="_blank" rel="noreferrer">
                  Google
                </a>
              )}
              {yelp && (
                <a className="btn btn-ghost" href={yelp} target="_blank" rel="noreferrer">
                  Yelp
                </a>
              )}
            </div>
          </article>
        )}
      </section>
    </div>
  )
}
