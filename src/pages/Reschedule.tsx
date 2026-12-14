import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { SlotGrid } from '../components/SlotGrid'
import { allItems } from '../lib/pricing'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'
import { HoldClock } from './HoldClock'

export function Reschedule() {
  const { id } = useParams()
  const { bookings, sessionId, holdForMove, reschedule, catalog } = useStore()
  const booking = bookings.find((item) => item.id === id && item.status === 'confirmed')
  const [picked, setPicked] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  usePage('Reschedule', 'Move your start time. Free until 12 hours before the start.')

  if (!booking) {
    return (
      <div className="wrap page-pad narrow">
        <h1>That booking is not in this browser.</h1>
        <Link to="/" className="btn btn-gold">
          Home
        </Link>
      </div>
    )
  }

  const items = [
    ...(booking.packageId ? [allItems(catalog).find((item) => item.id === booking.packageId)] : []),
    ...booking.singles.map((single) => allItems(catalog).find((item) => item.id === single.id)),
  ].filter((item): item is NonNullable<typeof item> => Boolean(item))
  const hold = bookings.find(
    (item) =>
      item.sessionId === sessionId &&
      item.slotId === picked &&
      item.status === 'hold' &&
      (item.expiresAt ?? 0) > Date.now(),
  )

  return (
    <div className="wrap page-pad">
      <p className="kicker">Reschedule</p>
      <h1>Move {formatSlot(booking.slotId)}.</h1>
      <p className="fine">Free until 12 hours before the start. Inside 12 hours, call or text.</p>
      {error && <p className="caution">{error}</p>}
      {done ? (
        <p className="nudge">
          Moved to {picked ? formatSlot(picked) : 'the new time'}.{' '}
          <Link to={`/confirmation/${booking.id}`}>Back to the confirmation</Link>
        </p>
      ) : (
        <>
          <SlotGrid
            selectedId={picked}
            items={items}
            vehicle={booking.vehicle}
            ignoreBookingId={booking.id}
            onPick={(slotId) => {
              const message = holdForMove(booking.id, slotId)
              setError(message ?? '')
              if (!message) setPicked(slotId)
            }}
          />
          {hold?.expiresAt && (
            <p className="fine">
              <HoldClock expiresAt={hold.expiresAt} />
            </p>
          )}
          <button
            type="button"
            className="btn btn-gold"
            disabled={!hold || !picked}
            onClick={() => {
              if (!picked) return
              const message = reschedule(booking.id, picked)
              setError(message ?? '')
              if (!message) setDone(true)
            }}
          >
            Save the new time
          </button>
        </>
      )}
    </div>
  )
}
