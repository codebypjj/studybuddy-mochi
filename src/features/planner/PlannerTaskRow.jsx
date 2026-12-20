import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import PlanPanel from './PlanPanel.jsx'
import { formatDateShort } from '../../lib/dates.js'
import { buildPlanChange, isPlanUnchanged, normalizeTime } from '../tasks/plannerRules.js'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_NOT_FOUND_CODE,
  describeDue,
  getDueState,
  isOpen,
} from '../tasks/taskRules.js'

const MISSING_TASK_MESSAGE = 'This task no longer exists. The list has been refreshed.'

// variant: 'day' (planned for the shown day), 'carried' (planned before today),
// or 'needs' (no planned date yet).
export default function PlannerTaskRow({
  task,
  subjectName,
  topicName,
  today,
  selectedDate,
  variant,
  onSetStatus,
  onPlan,
}) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const isDone = task.status === 'completed'
  const open = isOpen(task)
  const dueState = getDueState(task, today)
  const dueText = describeDue(dueState, task.due_date, today)
  const start = normalizeTime(task.planned_start)
  const end = normalizeTime(task.planned_end)
  const timeText = start && end ? `${start}\u2013${end}` : ''

  async function changeStatus(status) {
    if (busy) return
    setErrorMessage('')
    setBusy(true)
    try {
      await onSetStatus(task.id, status)
    } catch (err) {
      console.error('Could not update the task:', err)
      setErrorMessage(
        err.code === TASK_NOT_FOUND_CODE
          ? MISSING_TASK_MESSAGE
          : 'Could not update the task. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  // Only the three planned_ columns are sent (see setTaskPlan).
  async function submitPlan(change) {
    if (busy) return
    if (isPlanUnchanged(task, change)) {
      setPanelOpen(false)
      return
    }
    setErrorMessage('')
    setBusy(true)
    try {
      await onPlan(task.id, change)
      setPanelOpen(false)
    } catch (err) {
      console.error('Could not save the plan:', err)
      setErrorMessage(
        err.code === TASK_NOT_FOUND_CODE
          ? MISSING_TASK_MESSAGE
          : 'Could not save the plan. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  function moveToToday() {
    submitPlan(buildPlanChange(today, task.planned_start, task.planned_end))
  }

  return (
    <li className={`task-row priority-${task.priority}${isDone ? ' is-done' : ''}`}>
      <div className="task-row-main">
        <label className="task-check">
          <input
            type="checkbox"
            checked={isDone}
            disabled={busy}
            aria-label={
              isDone
                ? `Mark "${task.title}" as not completed`
                : `Mark "${task.title}" as completed`
            }
            onChange={(e) => changeStatus(e.target.checked ? 'completed' : 'todo')}
          />
        </label>

        <div className="task-body">
          <p className="task-title">{task.title}</p>
          <div className="task-meta">
            {variant === 'carried' && task.planned_date && (
              <span className="due-badge due-overdue">
                Planned {formatDateShort(task.planned_date, today)}
              </span>
            )}
            {timeText && <span className="due-badge">{timeText}</span>}
            {dueText && <span className={`due-badge due-${dueState.kind}`}>{dueText}</span>}
            <span>{STATUS_LABELS[task.status]}</span>
            <span>{PRIORITY_LABELS[task.priority]} priority</span>
            {subjectName && (
              <span>
                {subjectName}
                {topicName ? ` \u203A ${topicName}` : ''}
              </span>
            )}
          </div>
        </div>

        {open && (
          <div className="task-actions">
            {variant === 'carried' && (
              <Button
                variant="soft"
                disabled={busy}
                aria-label={`Move "${task.title}" to today`}
                onClick={moveToToday}
              >
                Move to today
              </Button>
            )}
            <button
              type="button"
              className="icon-btn"
              disabled={busy}
              aria-expanded={panelOpen}
              aria-label={`Plan "${task.title}"`}
              onClick={() => {
                setErrorMessage('')
                setPanelOpen((isOpenNow) => !isOpenNow)
              }}
            >
              <CalendarDays size={20} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {panelOpen && open && (
        <PlanPanel
          task={task}
          defaultDate={selectedDate}
          busy={busy}
          onSubmit={submitPlan}
          onCancel={() => setPanelOpen(false)}
        />
      )}

      {errorMessage && (
        <p className="form-error task-error" role="alert">
          {errorMessage}
        </p>
      )}
    </li>
  )
}
