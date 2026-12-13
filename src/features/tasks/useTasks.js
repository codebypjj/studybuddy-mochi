import { useEffect, useState } from 'react'
import { fetchTasks } from './tasks.api.js'

export function useTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await fetchTasks()
        if (!cancelled) {
          setTasks(data)
          setError(null)
        }
      } catch (err) {
        console.error('Could not load tasks:', err)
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
    tasks,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
  }
}
