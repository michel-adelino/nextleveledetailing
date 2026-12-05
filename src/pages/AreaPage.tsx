import { Link, useParams } from 'react-router-dom'
import { JsonLd, usePage } from '../components/Meta'
import { businessLd } from '../lib/schema'
import { telHref } from '../lib/format'
import { useStore } from '../state/store'

export function AreaPage() {
  const { slug } = useParams()
  const { catalog } = useStore()
  const area = catalog.areas.find((item) => item.slug === slug)
  usePage(
    area ? `${area.name} mobile detailing` : 'Service area',
    area ? area.headline : 'Westside and South Bay mobile detailing.',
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

  return (
    <div className="wrap page-pad">
      <JsonLd data={businessLd(catalog, area.name)} />
      <p className="kicker">Service area</p>
      <h1>{area.name}</h1>
      <p className="lede">{area.headline}</p>
      <p>{area.body}</p>
      <p className="caution">{area.local}</p>
      <p className="fine">
        Extended and high-ticket work beyond the corridor is scheduled by phone or text at{' '}
        <a href={telHref(catalog.settings.phone)}>{catalog.settings.phoneDisplay}</a>.
      </p>
      <div className="hero-actions">
        <Link className="btn btn-gold" to="/book">
          Book in {area.name}
        </Link>
        <Link className="btn btn-line" to="/#services">
          See the menu
        </Link>
      </div>
      <h2 className="subhead">Also on the corridor</h2>
      <ul className="area-row">
        {catalog.areas
          .filter((item) => item.slug !== area.slug)
          .map((item) => (
            <li key={item.slug}>
              <Link to={`/areas/${item.slug}`}>{item.name}</Link>
            </li>
          ))}
      </ul>
    </div>
  )
}
