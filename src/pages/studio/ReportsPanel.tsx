import { formatMoney } from '../../lib/format'
import { useStore } from '../../state/store'
import type { Booking } from '../../types'

function tally(bookings: Booking[], pick: (booking: Booking) => string) {
  const rows = new Map<string, { count: number; revenue: number }>()
  for (const booking of bookings) {
    if (booking.status !== 'confirmed') continue
    const key = pick(booking) || '(direct)'
    const row = rows.get(key) ?? { count: 0, revenue: 0 }
    row.count += 1
    row.revenue += booking.total
    rows.set(key, row)
  }
  return [...rows.entries()].sort((a, b) => b[1].revenue - a[1].revenue)
}

function Chart({ title, rows }: { title: string; rows: [string, { count: number; revenue: number }][] }) {
  const max = Math.max(1, ...rows.map((row) => row[1].revenue))
  return (
    <div>
      <h3 className="subhead">{title}</h3>
      {rows.length === 0 && <p className="fine">No confirmed bookings yet.</p>}
      <table className="report">
        <thead>
          <tr>
            <th>Source</th>
            <th>Bookings</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, row]) => (
            <tr key={key}>
              <td>
                {key}
                <span className="bar-track" aria-hidden="true">
                  <span className="bar-fill" style={{ width: `${(row.revenue / max) * 100}%` }} />
                </span>
              </td>
              <td className="nums">{row.count}</td>
              <td className="nums">{formatMoney(row.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ReportsPanel() {
  const { bookings } = useStore()
  return (
    <section className="studio-block">
      <h2>Reports</h2>
      <Chart title="By city" rows={tally(bookings, (booking) => booking.city || booking.citySlug)} />
      <Chart title="By UTM source" rows={tally(bookings, (booking) => booking.utmSource)} />
    </section>
  )
}
