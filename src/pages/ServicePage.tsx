import { Link, useParams } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { FourPay } from '../components/FourPay'
import { formatHm, formatMoney } from '../lib/format'
import { findItem } from '../lib/pricing'
import { useStore } from '../state/store'
import { VEHICLES } from '../types'

export function ServicePage() {
  const { slug } = useParams()
  const { catalog, cart, togglePackage, toggleSingle } = useStore()
  const item = findItem(catalog, slug)
  usePage(item ? `${item.title} detailing` : 'Service', item?.short ?? 'Next Level services.')

  if (!item) {
    return (
      <div className="wrap page-pad narrow">
        <h1>That service is not on the menu.</h1>
        <Link to="/#services" className="btn btn-gold">
          Back to the menu
        </Link>
      </div>
    )
  }

  const selected = item.kind === 'package' ? cart.packageId === item.id : cart.singleIds.includes(item.id)
  const price = item.prices[cart.vehicle]
  const minutes = item.runtimeMinutes?.[cart.vehicle] ?? item.durationMin
  const cities = catalog.areas.filter((area) => area.active !== false)

  return (
    <article className="wrap page-pad service-page">
      <div className="sheet-media">
        {item.videoUrl ? (
          <video controls playsInline preload="none" poster={item.poster}>
            <source src={item.videoUrl} />
          </video>
        ) : (
          <img src={item.poster} alt="" width={1600} height={900} />
        )}
      </div>
      <p className="kicker">{item.kind === 'package' ? 'Package' : 'Single service'}</p>
      <h1>{item.title}</h1>
      <p className="lede">{item.short}</p>
      <p className="money price-lg">{formatMoney(price)}</p>
      <FourPay total={price} />
      <p className="fine nums">{formatHm(minutes)} · prices follow the vehicle selected on the menu</p>
      <ul className="price-table">
        {VEHICLES.map((vehicle) => (
          <li key={vehicle.id}>
            <span>{vehicle.label}</span>
            <span className="money">{formatMoney(item.prices[vehicle.id])}</span>
          </li>
        ))}
      </ul>
      <p>{item.description}</p>
      {item.caution && <p className="caution">{item.caution}</p>}
      <ul className="checklist">
        {item.checklist.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="fine">We never work on the roof (“sky”) of a car.</p>
      <h2 className="subhead">Cities we come to</h2>
      <ul className="area-row">
        {cities.map((area) => (
          <li key={area.slug}>
            <Link to={`/areas/${area.slug}`}>{area.name}</Link>
          </li>
        ))}
      </ul>
      <div className="hero-actions">
        <button
          type="button"
          className="btn btn-gold"
          onClick={() => (item.kind === 'package' ? togglePackage(item.id) : toggleSingle(item.id))}
        >
          {selected ? 'Added' : 'Add to booking'}
        </button>
        <Link className="btn btn-line" to="/book">
          Choose a window
        </Link>
      </div>
    </article>
  )
}
