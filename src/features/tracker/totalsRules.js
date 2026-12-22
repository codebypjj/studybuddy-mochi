import { startOfWeek, todayLocal } from '../../lib/dates.js'

// Study totals from finished sessions. A session counts toward the day it STARTED,
// on this device's calendar. Weeks start on Monday. Subjects are for this month.
export function summarizeStudyTime(sessions, nowMs) {
  const today = todayLocal(new Date(nowMs))
  const thisWeek = startOfWeek(today)
  const thisMonth = today.slice(0, 7)
  const totals = { today: 0, week: 0, month: 0 }
  const perSubject = new Map()

  for (const session of sessions) {
    if (session.status !== 'completed') continue
    const day = todayLocal(new Date(session.started_at))
    const seconds = session.accumulated_seconds

    if (day === today) totals.today += seconds
    if (startOfWeek(day) === thisWeek) totals.week += seconds
    if (day.slice(0, 7) === thisMonth) {
      totals.month += seconds
      perSubject.set(session.subject_id, (perSubject.get(session.subject_id) ?? 0) + seconds)
    }
  }

  const bySubject = [...perSubject]
    .map(([subjectId, seconds]) => ({ subjectId, seconds }))
    .sort((a, b) => b.seconds - a.seconds)

  return { ...totals, bySubject }
}
