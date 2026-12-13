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

  // After an edit or status change, the server sends back the saved row.
  // Swapping it in right away means the screen shows exactly what was saved,
  // with no refetch and no moment where the old state is still visible.
  function replaceTask(updatedTask) {
    setTasks((current) =>
      current.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
    )
  }

  function removeTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id))
  }

  return {
    tasks,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
    replaceTask,
    removeTask,
  }
}
