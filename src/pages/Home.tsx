import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Backdrop } from '../components/Backdrop'
import { Concierge } from '../components/Concierge'
import { Drawer } from '../components/Drawer'
import { JsonLd, usePage } from '../components/Meta'
import { DiamondNudge } from '../components/Nudge'
import { FourPay } from '../components/FourPay'
import { formatHm, formatMoney, telHref, waHref } from '../lib/format'
import { findItem, isLive } from '../lib/pricing'
import { businessLd, faqLd } from '../lib/schema'
import { useStore } from '../state/store'
import { VEHICLES } from '../types'
import type { CatalogItem, VehicleSize } from '../types'

const BADGES = [
  ['Insured & Bonded', 'Coverage on every visit'],
  ['IDA & Famous Detail Academy', 'Certified and trained'],
  ['Los Angeles & Santa Monica', 'City business licensed'],
  ['HOA & garage approved', 'Mat + quiet electric rig'],
]

export function Home() {
  const { catalog, cart, setVehicle, togglePackage, toggleSingle } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const close = useCallback(() => setOpenId(null), [])
  const openItem = findItem(catalog, openId)
  const heroPoster = catalog.packages.find((item) => item.id === 'silver')?.poster ?? ''
  const polishPoster = catalog.packages.find((item) => item.id === 'platinum')?.poster ?? ''
  const afterPoster = catalog.packages.find((item) => item.id === 'diamond')?.poster ?? ''

  usePage(
    'Next Level E-Detailing',
    'Luxury mobile detailing for the Westside and South Bay coast. Zero-runoff, battery-powered, HOA and garage approved.',
  )

  return (
    <>
      <JsonLd data={businessLd(catalog)} />
      <JsonLd data={faqLd(catalog)} />
      <section id="hero" className="hero">
        <Backdrop poster={heroPoster} video={catalog.settings.heroVideo} />
        <div className="stage-shade hero-shade" />
        <div className="wrap hero-copy">
          <p className="kicker">Westside & South Bay coast</p>
          <h1 className="wordmark">
            Next Level
            <span>E-Detailing</span>
          </h1>
          <p className="lede">
            Eco-friendly, zero-runoff, battery-powered luxury detailing. We come to the car.
          </p>
          <ul className="badges">
            {BADGES.map(([title, note]) => (
              <li key={title} className="badge">
                <strong>{title}</strong>
                {note}
              </li>
            ))}
          </ul>
          <p className="fine">Zero-runoff containment mat. 100% quiet battery-powered electric rig.</p>
          <div className="hero-actions">
            <a className="btn btn-ghost" href={telHref(catalog.settings.phone)}>
              Call
            </a>
            <a className="btn btn-ghost" href={waHref(catalog.settings.phone)} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            <Link className="btn btn-gold" to="/book">
              Book now
            </Link>
          </div>
        </div>
      </section>

      <section id="services" className="stage">
        <Backdrop poster={polishPoster} video={catalog.settings.polishVideo} />
        <div className="stage-shade" />
        <div className="wrap stage-copy">
          <div className="section-head">
            <p className="kicker">Service menu</p>
            <h2>
              {catalog.packages.filter(isLive).length} packages. {catalog.singles.filter(isLive).length} single services.
            </h2>
            <p>Open any item for the clip and the full checklist before you pay.</p>
          </div>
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
          <div className="card-grid packages">
            {catalog.packages.filter(isLive).map((item) => (
              <ServiceCard
                key={item.id}
                item={item}
                selected={cart.packageId === item.id}
                vehicle={cart.vehicle}
                onOpen={() => setOpenId(item.id)}
                onToggle={() => togglePackage(item.id)}
              />
            ))}
          </div>
          <h3 className="subhead">Single services</h3>
          <div className="card-grid singles">
            {catalog.singles.filter(isLive).map((item) => (
              <ServiceCard
                key={item.id}
                item={item}
                selected={cart.singleIds.includes(item.id)}
                vehicle={cart.vehicle}
                onOpen={() => setOpenId(item.id)}
                onToggle={() => toggleSingle(item.id)}
              />
            ))}
          </div>
          <DiamondNudge />
        </div>
      </section>

      <section id="questions" className="stage stage-tight">
        <Backdrop poster={afterPoster} video={catalog.settings.afterVideo} />
        <div className="stage-shade" />
        <div className="wrap stage-copy">
          <div className="section-head">
            <p className="kicker">Westside knowledge</p>
            <h2>Common questions from Westside vehicle owners</h2>
          </div>
          <div className="close-grid">
            <div className="faq">
              {catalog.faqs.map((faq) => (
                <details key={faq.q}>
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </details>
              ))}
            </div>
            <Concierge />
          </div>
          <h3 className="subhead">On the corridors</h3>
          <ul className="socials">
            {catalog.socials.map((social) => (
              <li key={social.id}>
                <a href={social.href} target="_blank" rel="noreferrer">
                  <span>{social.short}</span>
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
          <ul className="reviews">
            {catalog.reviews.map((review) => (
              <li key={review.name}>
                <p>{review.text}</p>
                <p className="fine">
                  {review.name} · {review.area}
                </p>
              </li>
            ))}
          </ul>
          <ul className="area-row">
            {catalog.areas.filter(isLive).map((area) => (
              <li key={area.slug}>
                <Link to={`/areas/${area.slug}`}>{area.name}</Link>
              </li>
            ))}
          </ul>
          <p className="fine">Outside this list, extended and high-ticket work is by phone or text.</p>
          <Link to="/club" className="btn btn-line">
            Maintenance Club
          </Link>
        </div>
      </section>
      <Drawer item={openItem ?? null} onClose={close} />
    </>
  )
}

function ServiceCard({
  item,
  selected,
  vehicle,
  onOpen,
  onToggle,
}: {
  item: CatalogItem
  selected: boolean
  vehicle: VehicleSize
  onOpen: () => void
  onToggle: () => void
}) {
  const price = item.prices[vehicle]
  const minutes = item.runtimeMinutes?.[vehicle] ?? item.durationMin
  return (
    <article className={selected ? 'card is-on' : 'card'}>
      <button type="button" className="card-hit" onClick={onOpen} aria-label={`${item.title} details`}>
        <img src={item.poster} alt="" width={800} height={500} />
      </button>
      <div className="card-copy">
        <h3>{item.title}</h3>
        <p className="clamp">{item.short}</p>
        <p className="money">{formatMoney(price)}</p>
        <FourPay total={price} />
        <p className="fine nums">{formatHm(minutes)}</p>
        <div className="card-actions">
          <button type="button" className="btn btn-line btn-sm" onClick={onOpen}>
            Details
          </button>
          <button type="button" className="btn btn-gold btn-sm" onClick={onToggle}>
            {selected ? 'Added' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
