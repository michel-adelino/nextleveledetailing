import { formatMoney, fourPay } from '../lib/format'

export function FourPay({ total }: { total: number }) {
  if (total <= 0) return null
  return (
    <p className="inst">
      or 4 interest-free payments of <span className="money">{formatMoney(fourPay(total))}</span>
    </p>
  )
}
