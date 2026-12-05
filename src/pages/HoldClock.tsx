import { useEffect, useState } from 'react'

export function HoldClock({ expiresAt }: { expiresAt: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const left = Math.max(0, expiresAt - now)
  const minutes = Math.floor(left / 60000)
  const seconds = Math.floor((left % 60000) / 1000)
  return (
    <span className="money">
      Hold {minutes}:{String(seconds).padStart(2, '0')}
    </span>
  )
}
