import { useEffect, useState } from 'react'
import { fetchTopics } from './topics.api.js'

export function useTopics() {
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await fetchTopics()
        if (!cancelled) {
          setTopics(data)
          setError(null)
        }
      } catch (err) {
        console.error('Could not load topics:', err)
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

  return {
    topics,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
  }
}
