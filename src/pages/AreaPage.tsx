import { Link, useParams } from 'react-router-dom'
import { JsonLd, usePage } from '../components/Meta'
import { cityGraphLd } from '../lib/schema'
import { isLive } from '../lib/pricing'
import { useStore } from '../state/store'

function nearby(areas: { slug: string; name: string; active?: boolean }[], slug: string) {
  const live = areas.filter((area) => area.active !== false)
  const index = live.findIndex((area) => area.slug === slug)
  if (index < 0) return []
  const picks = []
  for (let step = 1; picks.length < 4 && step < live.length; step += 1) {
    const area = live[(index + step) % live.length]
    if (area) picks.push(area)
  }
  return picks
}

export function AreaPage() {
  const { slug } = useParams()
  const { catalog } = useStore()
  const area = catalog.areas.find((item) => item.slug === slug && item.active !== false)
  const intro = area?.uniqueIntro || area?.body || ''
  usePage(
    area ? `${area.name} mobile detailing | Next Level E-Detailing` : 'Service area',
    area ? intro.slice(0, 160) : 'Westside and South Bay mobile detailing.',
  )

  if (!area) {
    return (
      <div className="wrap page-pad narrow">
        <h1>That city is outside this menu.</h1>
        <Link to="/" className="btn btn-gold">
          Home
        </Link>
      </div>
    )
  }

  const services = [...catalog.packages, ...catalog.singles].filter(isLive)
  const others = nearby(catalog.areas, area.slug)

  return (
    <div className="wrap page-pad">
      <JsonLd data={cityGraphLd(catalog, area)} />
      <p className="kicker">Service area</p>
      <h1>{area.name}</h1>
      {area.headline && <p className="lede">{area.headline}</p>}
      <p>{intro}</p>
      {area.neighborhoods.length > 0 && (
        <>
          <h2 className="subhead">Neighborhoods</h2>
          <p>{area.neighborhoods.join(', ')}</p>
        </>
      )}
      {area.landmarks.length > 0 && (
        <>
          <h2 className="subhead">Landmarks</h2>
          <p>{area.landmarks.join(', ')}</p>
        </>
      )}
      {area.zipCodes.length > 0 && <p className="fine">ZIP codes {area.zipCodes.join(', ')}</p>}
      <p className="caution">{area.localNotes || area.local}</p>
      <h2 className="subhead">Services in {area.name}</h2>
      <ul className="link-list">
        {services.map((item) => (
          <li key={item.id}>
            <Link to={`/services/${item.slug}`}>{item.title}</Link>
          </li>
        ))}
      </ul>
      {area.faqs.length > 0 && (
        <>
          <h2 className="subhead">Local questions</h2>
          <div className="faq">
            {area.faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p>{faq.a}</p>
              </details>
            ))}
          </div>
        </>
      )}
      <div className="hero-actions">
        <Link className="btn btn-gold" to={`/book?city=${area.slug}`}>
          Book in {area.name}
        </Link>
        <Link className="btn btn-line" to="/#services">
          See the menu
        </Link>
      </div>
      <h2 className="subhead">Nearby areas</h2>
      <ul className="area-row">
        {others.map((item) => (
          <li key={item.slug}>
            <Link to={`/areas/${item.slug}`}>{item.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
