import { formatDuration } from './timerRules.js'
import { summarizeStudyTime } from './totalsRules.js'
import { useNow } from './useNow.js'
import './totals.css'

export default function StudyTotals({ sessions, subjects }) {
  const nowMs = useNow(true) // so "today" moves on after midnight
  const { today, week, month, bySubject } = summarizeStudyTime(sessions, nowMs)
  const periods = [
    ['Today', today],
    ['This week', week],
    ['This month', month],
  ]

  return (
    <section className="totals" aria-labelledby="totals-heading">
      <h2 id="totals-heading">Study time</h2>
      <dl className="totals-grid">
        {periods.map(([name, seconds]) => (
          <div key={name} className="totals-item">
            <dt>{name}</dt>
            <dd>{seconds === 0 ? '0m' : formatDuration(seconds)}</dd>
          </div>
        ))}
      </dl>

      {bySubject.length > 0 && (
        <>
          <h3>By subject this month</h3>
          <ul className="totals-subjects">
            {bySubject.map(({ subjectId, seconds }) => (
              <li key={subjectId}>
                <span>{subjects.find((s) => s.id === subjectId)?.name ?? 'Unknown subject'}</span>
                <strong>{formatDuration(seconds)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
