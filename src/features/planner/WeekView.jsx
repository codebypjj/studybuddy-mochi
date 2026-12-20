import { formatDateShort } from '../../lib/dates.js'
import { getSessionsForDate } from '../reviewcenter/reviewSessionRules.js'
import { getWeekPlan } from '../tasks/plannerRules.js'

const MAX_TITLES = 3

// Seven day cards for one week. Tapping a card opens that day in the Day view.
// Review-center sessions show only as a count, so the cards stay short.
export default function WeekView({ tasks, sessions = [], weekStart, today, onSelectDay }) {
  const week = getWeekPlan(tasks, weekStart)

  return (
    <ul className="week-grid">
      {week.map(({ date, tasks: dayTasks }) => {
        const label = formatDateShort(date, today)
        const shown = dayTasks.slice(0, MAX_TITLES)
        const extra = dayTasks.length - shown.length
        const sessionCount = getSessionsForDate(sessions, date).length

        const taskText =
          dayTasks.length > 0
            ? `${dayTasks.length} ${dayTasks.length === 1 ? 'task' : 'tasks'}`
            : sessionCount > 0
              ? ''
              : 'Nothing planned'
        const sessionText =
          sessionCount > 0
            ? `${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}`
            : ''
        const countText = [taskText, sessionText].filter(Boolean).join(' \u00B7 ')

        return (
          <li key={date}>
            <button
              type="button"
              className={`week-day${date === today ? ' is-today' : ''}`}
              aria-label={`${label}, ${countText}. Open this day`}
              onClick={() => onSelectDay(date)}
            >
              <span className="week-day-label">
                {label}
                {date === today ? ' (today)' : ''}
              </span>
              <span className="week-day-count">{countText}</span>
              {shown.length > 0 && (
                <span className="week-day-titles">
                  {shown.map((task) => (
                    <span key={task.id} className={task.status === 'completed' ? 'is-done' : ''}>
                      {task.title}
                    </span>
                  ))}
                  {extra > 0 && <span>+{extra} more</span>}
                </span>
              )}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
