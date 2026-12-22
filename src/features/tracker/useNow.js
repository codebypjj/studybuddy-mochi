import { useEffect, useState } from 'react'

// The current time, refreshed every second while `ticking`, and again when the tab
// comes back into view. It only triggers re-renders: elapsed time is always computed
// from the saved timestamps, never by counting these ticks.
export function useNow(ticking) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const update = () => setNowMs(Date.now())
    const first = setTimeout(update, 0)
    const interval = ticking ? setInterval(update, 1000) : null
    document.addEventListener('visibilitychange', update)

    return () => {
      clearTimeout(first)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [ticking])

  return nowMs
}
