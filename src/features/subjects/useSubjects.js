import { useEffect, useState } from 'react'
import { fetchSubjects } from './subjects.api.js'

export function useSubjects() {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await fetchSubjects()
        if (!cancelled) {
          setSubjects(data)
          setError(null)
        }
      } catch (err) {
        console.error('Could not load subjects:', err)
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    // If the page closes (or React re-runs this effect) mid-request, ignore the late answer.
    return () => {
      cancelled = true
    }
  }, [reloadCount])

  return {
    subjects,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
  }
}
