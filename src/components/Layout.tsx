import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { formatMoney, telHref } from '../lib/format'
import { useStore } from '../state/store'

function inField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest('input, textarea, select'))
}

export function Layout() {
  const { pathname } = useLocation()
  const { catalog, quote } = useStore()
  const [solid, setSolid] = useState(pathname !== '/')
  const [seen, setSeen] = useState({ path: pathname, gone: false })
  if (seen.path !== pathname) setSeen({ path: pathname, gone: false })
  const pastHero = pathname === '/' && seen.gone
  const [kb, setKb] = useState(false)
  const phone = catalog.settings.phone

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setSolid(pathname !== '/' || window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  useEffect(() => {
    if (pathname !== '/') return
    const hero = document.getElementById('hero')
    if (!hero) return
    const observer = new IntersectionObserver(([entry]) => {
      setSeen((current) => ({ ...current, gone: !entry.isIntersecting }))
    }, { threshold: 0 })
    observer.observe(hero)
    return () => observer.disconnect()
  }, [pathname])

  useEffect(() => {
    const onIn = (event: FocusEvent) => {
      if (!inField(event.target)) return
      setKb(true)
      document.body.classList.add('kb')
    }
    const onOut = () => {
      requestAnimationFrame(() => {
        const typing = inField(document.activeElement)
        setKb(typing)
        document.body.classList.toggle('kb', typing)
      })
    }
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => {
      document.removeEventListener('focusin', onIn)
      document.removeEventListener('focusout', onOut)
      document.body.classList.remove('kb')
    }
  }, [])

  const marketing = pathname === '/club' || pathname.startsWith('/areas/') || pathname.startsWith('/services/')
  const showBar = !kb && (pathname === '/' ? pastHero : marketing)

  useEffect(() => {
    document.body.classList.toggle('has-bar', showBar)
    return () => document.body.classList.remove('has-bar')
  }, [showBar])

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className={solid ? 'site-header is-solid' : 'site-header'}>
        <div className="header-inner">
          <Link to="/" className="brand">
            <span>Next Level</span>
            <small>E-Detailing</small>
          </Link>
          <nav className="header-actions" aria-label="Primary">
            <Link to="/club" className="text-btn">
              Club
            </Link>
            <a className="text-btn" href={telHref(phone)}>
              Call
            </a>
            <Link to="/book" className="btn btn-gold btn-sm">
              Book now
            </Link>
          </nav>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <p className="brand footer-brand">
              <span>Next Level</span>
              <small>E-Detailing</small>
            </p>
            <p className="fine">
              Zero-runoff, battery-powered mobile detailing for the Westside and the South Bay coast.
            </p>
            <p>
              <a href={telHref(phone)}>{catalog.settings.phoneDisplay}</a>
            </p>
          </div>
          <div>
            <p className="kicker">Services</p>
            <ul className="link-list">
              {catalog.packages.filter((item) => item.active !== false).map((item) => (
                <li key={item.id}>
                  <Link to={`/services/${item.slug}`}>{item.title}</Link>
                </li>
              ))}
              {catalog.singles.filter((item) => item.active !== false).map((item) => (
                <li key={item.id}>
                  <Link to={`/services/${item.slug}`}>{item.title}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="kicker">Corridor</p>
            <ul className="link-list">
              {catalog.areas.filter((area) => area.active !== false).map((area) => (
                <li key={area.slug}>
                  <Link to={`/areas/${area.slug}`}>{area.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="wrap footer-end">
          <Link to="/studio">Owner studio</Link>
          <Link to="/sitemap">Sitemap</Link>
          <span>Insured & bonded · LA & Santa Monica licensed</span>
        </div>
      </footer>
      <div className={showBar ? 'bookbar is-on' : 'bookbar'} inert={!showBar}>
        <p>
          {quote.count === 0 ? (
            'Choose a service'
          ) : (
            <>
              <b className="money">{quote.count}</b> {quote.count === 1 ? 'service' : 'services'}
              <b className="money">{formatMoney(quote.total)}</b>
            </>
          )}
        </p>
        <Link to="/book" className="btn btn-gold btn-sm">
          Book now
        </Link>
      </div>
    </>
  )
}
