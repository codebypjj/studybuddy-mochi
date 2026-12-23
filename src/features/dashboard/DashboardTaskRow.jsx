import { formatDateShort } from '../../lib/dates.js'
import { normalizeTime } from '../tasks/plannerRules.js'
import { describeDue, getDueState } from '../tasks/taskRules.js'
import { isCarriedOver } from './dashboardRules.js'

export default function DashboardTaskRow({ task, subjectName, today, busy, onToggle }) {
  const isDone = task.status === 'completed'
  const dueState = getDueState(task, today)
  const dueText = describeDue(dueState, task.due_date, today)
  const start = normalizeTime(task.planned_start)
  const end = normalizeTime(task.planned_end)
  const timeText = task.planned_date === today && start && end ? `${start}\u2013${end}` : ''

  return (
    <li className={`task-row priority-${task.priority}${isDone ? ' is-done' : ''}`}>
      <div className="task-row-main">
        <label className="task-check">
          <input
            type="checkbox"
            checked={isDone}
            disabled={busy}
            aria-label={
              isDone ? `Mark "${task.title}" as not completed` : `Mark "${task.title}" as completed`
            }
            onChange={(e) => onToggle(task, e.target.checked)}
          />
        </label>
        <div className="task-body">
          <p className="task-title">{task.title}</p>
          <div className="task-meta">
            {isCarriedOver(task, today) && (
              <span className="due-badge">
                Planned {formatDateShort(task.planned_date, today)}
              </span>
            )}
            {timeText && <span className="due-badge">{timeText}</span>}
            {dueText && <span className={`due-badge due-${dueState.kind}`}>{dueText}</span>}
            {subjectName && <span>{subjectName}</span>}
          </div>
        </div>
      </div>
    </li>
  )
}
