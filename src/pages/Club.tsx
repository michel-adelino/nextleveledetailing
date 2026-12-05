import { Link } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { formatMoney } from '../lib/format'
import { useStore } from '../state/store'

export function Club() {
  const { catalog, bookings, club, setClubActive } = useStore()
  const { settings } = catalog
  usePage('Maintenance Club', settings.clubBody)
  const last = [...bookings].reverse().find((booking) => !booking.internal)
  const pack = catalog.packages.find((item) => item.id === last?.packageId)
  const unlocked = Boolean(pack && ['gold', 'platinum', 'diamond'].includes(pack.tier ?? ''))
  const silver = catalog.packages.find((item) => item.id === 'silver')
  const gold = catalog.packages.find((item) => item.id === 'gold')
  const size = last?.vehicle ?? 'coupe'
  const uses = bookings.filter(
    (booking) =>
      !booking.internal &&
      booking.referralCode.trim().toUpperCase() === settings.referralCode.trim().toUpperCase(),
  ).length

  return (
    <div className="wrap page-pad narrow">
      <p className="kicker">Maintenance Club</p>
      <h1>{settings.clubHeadline}</h1>
      <p className="lede">{settings.clubBody}</p>
      {unlocked && silver && gold ? (
        <aside className="nudge">
          <p className="kicker">Unlocked</p>
          <p>
            Your {pack?.title} visit holds the next Gold detail at the Silver price:{' '}
            <span className="money">{formatMoney(silver.prices[size])}</span> instead of{' '}
            <span className="money">{formatMoney(gold.prices[size])}</span>.
          </p>
          <Link to="/book" className="btn btn-gold">
            Book the return visit
          </Link>
        </aside>
      ) : (
        <p>Book Gold, Platinum, or Diamond once to unlock Gold-level treatment at the Silver price.</p>
      )}
      <section className="studio-block">
        <h2>Optional monthly plan</h2>
        <p>
          <span className="money">{formatMoney(settings.clubMonthly)}</span> a month. Leave anytime from this page. No
          fee, no remaining balance.
        </p>
        {club.active ? (
          <button type="button" className="btn btn-line" onClick={() => setClubActive(false)}>
            Cancel the monthly plan
          </button>
        ) : (
          <button type="button" className="btn btn-gold" onClick={() => setClubActive(true)}>
            Start the monthly plan
          </button>
        )}
        <p className="fine">{club.active ? 'The monthly plan is on in this browser.' : 'The monthly plan is off.'}</p>
      </section>
      <section className="studio-block">
        <h2>Neighbor referral</h2>
        <p>
          Share <strong>{settings.referralCode}</strong>. A neighbor saves{' '}
          <span className="money">{formatMoney(settings.referralOff)}</span> when they enter it at booking and no coupon
          is applied.
        </p>
        <p className="fine">Used on {uses} {uses === 1 ? 'booking' : 'bookings'} saved in this browser.</p>
      </section>
    </div>
  )
}
