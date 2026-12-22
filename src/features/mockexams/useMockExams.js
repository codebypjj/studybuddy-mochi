import { useEffect, useState } from 'react'
import { fetchMockExams } from './mockExams.api.js'

export function useMockExams() {
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await fetchMockExams()
        if (!cancelled) {
          setExams(data)
          setError(null)
        }
      } catch (err) {
        console.error('Could not load mock exams:', err)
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

  function addExam(exam) {
    setExams((current) => [...current, exam])
  }

  function removeExam(id) {
    setExams((current) => current.filter((exam) => exam.id !== id))
  }

  return {
    exams,
    loading,
    error,
    reload: () => setReloadCount((count) => count + 1),
    addExam,
    removeExam,
  }
}
