import { formatMoney } from '../lib/format'
import { diamondOffer } from '../lib/pricing'
import { useStore } from '../state/store'

export function DiamondNudge() {
  const { catalog, cart, applyDiamond } = useStore()
  const offer = diamondOffer(catalog, cart)
  if (!offer) return null

  return (
    <aside className="nudge">
      <p className="kicker">Upgrade to Diamond</p>
      <p>
        Selected services are <span className="money">{formatMoney(offer.sum)}</span>. Diamond is{' '}
        <span className="money">{formatMoney(offer.target)}</span> and includes full inside and out, the engine bay
        wash, and Bio-Bombs.
        {offer.sum > offer.target
          ? ` That is ${formatMoney(offer.sum - offer.target)} more than the bundle.`
          : ''}
      </p>
      <button type="button" className="btn btn-gold" onClick={applyDiamond}>
        Upgrade to Diamond
      </button>
    </aside>
  )
}
