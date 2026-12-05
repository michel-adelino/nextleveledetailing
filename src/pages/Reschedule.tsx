import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePage } from '../components/Meta'
import { SlotGrid } from '../components/SlotGrid'
import { formatSlot } from '../lib/slots'
import { useStore } from '../state/store'
import { HoldClock } from './HoldClock'

export function Reschedule() {
  const { id } = useParams()
  const { bookings, holds, sessionId, holdSlot, reschedule } = useStore()
  const booking = bookings.find((item) => item.id === id && !item.internal)
  const [picked, setPicked] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  usePage('Reschedule', 'Move your window. Free until 12 hours before the start.')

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

  const hold = holds.find((item) => item.slotId === picked && item.sessionId === sessionId)

  return (
    <div className="wrap page-pad">
      <p className="kicker">Reschedule</p>
      <h1>Move {formatSlot(booking.slotId)}.</h1>
      <p className="fine">Free until 12 hours before the window. Inside 12 hours, call or text.</p>
      {error && <p className="caution">{error}</p>}
      {done ? (
        <p className="nudge">
          Moved to {picked ? formatSlot(picked) : 'the new window'}.{' '}
          <Link to={`/confirmation/${booking.id}`}>Back to the confirmation</Link>
        </p>
      ) : (
        <>
          <SlotGrid
            selectedId={picked}
            blocksEvening={booking.blocksEvening}
            ignoreBookingId={booking.id}
            onPick={(slotId) => {
              const message = holdSlot(slotId, {
                ignoreBookingId: booking.id,
                blocksEvening: booking.blocksEvening,
              })
              setError(message ?? '')
              if (!message) setPicked(slotId)
            }}
          />
          {hold && <p className="fine"><HoldClock expiresAt={hold.expiresAt} /></p>}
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
            Save the new window
          </button>
        </>
      )}
    </div>
  )
}
