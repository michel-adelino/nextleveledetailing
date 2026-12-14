import { useEffect, useRef, useState } from 'react'
import { formatCountdown } from '../lib/format'

export function HoldClock({ expiresAt, onExpire }: { expiresAt: number; onExpire?: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  const fired = useRef(false)

  useEffect(() => {
    fired.current = false
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [expiresAt])

  const left = Math.max(0, expiresAt - now)

  useEffect(() => {
    if (left > 0 || fired.current) return
    fired.current = true
    onExpire?.()
  }, [left, onExpire])

  return <span className="nums">Your time is held for {formatCountdown(left)}</span>
}
