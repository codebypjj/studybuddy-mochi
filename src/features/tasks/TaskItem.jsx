import { useState } from 'react'
import { CalendarClock, Pencil, Play, Trash2 } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import TaskForm from './TaskForm.jsx'
import ReschedulePanel from './ReschedulePanel.jsx'
import { canReschedule } from './taskReschedule.js'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_NOT_FOUND_CODE,
  describeDue,
  getDueState,
  isTaskUnchanged,
} from './taskRules.js'

const MISSING_TASK_MESSAGE = 'This task no longer exists. The list has been refreshed.'

export default function TaskItem({
  task,
  subjects,
  topics,
  subjectName,
  topicName,
  today,
  onUpdate,
  onSetStatus,
  onDelete,
}) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [rescheduling, setRescheduling] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [rescheduleError, setRescheduleError] = useState('')

  const dueState = getDueState(task, today)
  const dueText = describeDue(dueState, task.due_date, today)
  const isDone = task.status === 'completed'
  const showReschedule = canReschedule(task)
  const isOverdue = dueState.kind === 'overdue'

  // Complete, un-complete and start all share this. The buttons are disabled while
  // a request is running, and the guard below stops a second request from starting.
  async function changeStatus(status, failureMessage) {
    if (busy) return
    setErrorMessage('')
    setBusy(true)
    try {
      await onSetStatus(task.id, status)
    } catch (err) {
      console.error(failureMessage, err)
      setErrorMessage(err.code === TASK_NOT_FOUND_CODE ? MISSING_TASK_MESSAGE : failureMessage)
    } finally {
      setBusy(false)
    }
  }

  async function handleSave(fields) {
    // Nothing changed? Skip the request. Errors are thrown on purpose: TaskForm shows them.
    if (!isTaskUnchanged(task, fields)) {
      await onUpdate(task.id, fields)
    }
    setEditing(false)
  }

  function toggleReschedule() {
    setErrorMessage('')
    setRescheduleError('')
    setRescheduling((open) => !open)
  }

  // Only due_date is sent. The API allowlist keeps everything else untouched.
  async function handleReschedule(newDate) {
    if (busy) return
    if (newDate === task.due_date) {
      setRescheduling(false)
      return
    }
    setRescheduleError('')
    setBusy(true)
    try {
      await onUpdate(task.id, { due_date: newDate })
      setRescheduling(false)
    } catch (err) {
      console.error('Could not reschedule task:', err)
      setRescheduleError(
        err.code === TASK_NOT_FOUND_CODE
          ? MISSING_TASK_MESSAGE
          : 'Could not reschedule the task. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  function openDeleteDialog() {
    setDeleteError('')
    setConfirmingDelete(true)
  }

  async function handleConfirmDelete() {
    if (busy) return
    setDeleteError('')
    setBusy(true)
    try {
      await onDelete(task.id)
      // On success the row disappears from the list, which also closes the dialog.
    } catch (err) {
      console.error('Could not delete task:', err)
      setDeleteError(
        err.code === TASK_NOT_FOUND_CODE
          ? MISSING_TASK_MESSAGE
          : 'Could not delete the task. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="task-row is-editing">
        <TaskForm
          subjects={subjects}
          topics={topics}
          initialTask={task}
          submitLabel="Save changes"
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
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
            onChange={(e) =>
              changeStatus(
                e.target.checked ? 'completed' : 'todo',
                'Could not update the task. Please try again.',
              )
            }
          />
        </label>

        <div className="task-body">
          <p className="task-title">{task.title}</p>

          <div className="task-meta">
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

          {task.notes && <p className="task-notes">{task.notes}</p>}
        </div>

        <div className="task-actions">
          {task.status === 'todo' && (
            <Button
              variant="soft"
              disabled={busy}
              aria-label={`Start working on "${task.title}"`}
              onClick={() => changeStatus('in_progress', 'Could not start the task. Please try again.')}
            >
              <span className="btn-content">
                <Play size={18} aria-hidden="true" />
                Start
              </span>
            </Button>
          )}
          {showReschedule && isOverdue && (
            <Button
              variant="soft"
              disabled={busy}
              aria-expanded={rescheduling}
              aria-label={`Reschedule "${task.title}"`}
              onClick={toggleReschedule}
            >
              <span className="btn-content">
                <CalendarClock size={18} aria-hidden="true" />
                Reschedule
              </span>
            </Button>
          )}
          {showReschedule && !isOverdue && (
            <button
              type="button"
              className="icon-btn"
              disabled={busy}
              aria-expanded={rescheduling}
              aria-label={`Reschedule "${task.title}"`}
              onClick={toggleReschedule}
            >
              <CalendarClock size={20} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label={`Edit "${task.title}"`}
            onClick={() => {
              setErrorMessage('')
              setRescheduling(false)
              setEditing(true)
            }}
          >
            <Pencil size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label={`Delete "${task.title}"`}
            onClick={openDeleteDialog}
          >
            <Trash2 size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {rescheduling && showReschedule && (
        <ReschedulePanel
          currentDate={task.due_date}
          today={today}
          busy={busy}
          error={rescheduleError}
          onSubmit={handleReschedule}
          onCancel={() => setRescheduling(false)}
        />
      )}

      {errorMessage && (
        <p className="form-error task-error" role="alert">
          {errorMessage}
        </p>
      )}

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this task?"
          message={`"${task.title}" will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete"
          busyLabel="Deleting..."
          busy={busy}
          errorMessage={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </li>
  )
}
