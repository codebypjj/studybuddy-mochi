import { useEffect, useState } from 'react'
import { fetchSessions } from './reviewSessions.api.js'

export function useReviewSessions() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await fetchSessions()
        if (!cancelled) {
          setSessions(data)
          setError(null)
        }
      } catch (err) {
        console.error('Could not load review sessions:', err)
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [reloadCount])

  // After a save, the server sends back the saved row. Applying it right away means
  // the screen shows exactly what was saved, with no refetch.
  function addSession(session) {
    setSessions((current) => [...current, session])
  }

  function replaceSession(updated) {
    setSessions((current) =>
      current.map((session) => (session.id === updated.id ? updated : session)),
    )
  }

  function removeSession(id) {
    setSessions((current) => current.filter((session) => session.id !== id))
  }

  return {
    sessions,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
    addSession,
    replaceSession,
    removeSession,
  }
}
