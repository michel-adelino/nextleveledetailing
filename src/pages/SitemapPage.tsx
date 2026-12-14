import { usePage } from '../components/Meta'
import { renderSitemap } from '../lib/sitemap'
import { isLive } from '../lib/pricing'
import { useStore } from '../state/store'

export function SitemapPage() {
  const { catalog } = useStore()
  const xml = renderSitemap({
    services: [...catalog.packages, ...catalog.singles].filter(isLive),
    cities: catalog.areas.filter((area) => area.active !== false),
  })
  usePage('Sitemap', 'Pages on the Next Level E-Detailing demo.')

  return (
    <div className="wrap page-pad">
      <p className="kicker">Sitemap</p>
      <h1>Live pages in this browser.</h1>
      <p className="fine">
        Cities and services saved in the owner studio are included here. The file crawlers fetch is rebuilt from the
        launch menu when the site is deployed.
      </p>
      <pre className="code">{xml}</pre>
    </div>
  )
}
