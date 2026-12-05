import { useEffect, useRef } from 'react'
import { formatDuration, formatMoney, installmentAmounts } from '../lib/format'
import { useStore } from '../state/store'
import type { CatalogItem } from '../types'

export function Drawer({ item, onClose }: { item: CatalogItem | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const { cart, togglePackage, toggleSingle } = useStore()
  const open = Boolean(item)

  useEffect(() => {
    if (!item) return
    const previous = document.activeElement
    closeRef.current?.focus()
    document.body.setAttribute('data-overlay', 'true')
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.removeAttribute('data-overlay')
      document.removeEventListener('keydown', onKey)
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [item, onClose])

  if (!item) return null

  const selected = item.kind === 'package' ? cart.packageId === item.id : cart.singleIds.includes(item.id)
  const price = item.prices[cart.vehicle]
  const parts = item.installments ? installmentAmounts(price, item.installments) : []

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-media">
          {open && item.videoUrl ? (
            <video key={item.videoUrl} controls playsInline preload="none" poster={item.poster}>
              <source src={item.videoUrl} />
            </video>
          ) : (
            <img src={item.poster} alt="" width={1600} height={900} />
          )}
        </div>
        <div className="sheet-body">
          <button ref={closeRef} type="button" className="text-btn" onClick={onClose}>
            Close
          </button>
          <p className="kicker">{item.kind === 'package' ? 'Package' : 'Single service'}</p>
          <h2 id="sheet-title">{item.title}</h2>
          <p className="money price-lg">{formatMoney(price)}</p>
          {parts.length > 0 && (
            <p className="inst">
              or {parts.length} × <span className="money">{formatMoney(parts[0])}</span>, no fee added
            </p>
          )}
          <p className="fine">{formatDuration(item.durationMin)} on site</p>
          <p>{item.description}</p>
          {item.caution && <p className="caution">{item.caution}</p>}
          <ul className="checklist">
            {item.checklist.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => (item.kind === 'package' ? togglePackage(item.id) : toggleSingle(item.id))}
          >
            {selected ? 'Added' : 'Add to booking'}
          </button>
        </div>
      </div>
    </div>
  )
}
