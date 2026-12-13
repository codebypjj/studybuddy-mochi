// Pure task logic: no React, no Supabase. Easy to test, and reused later by the
// dashboard and notifications.

import { daysBetween, formatDateShort, isValidDateString } from '../../lib/dates.js'

export const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  completed: 'Completed',
}

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

// Lower number = more important, so High sorts first.
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

// "Upcoming" = due within the next 7 days (not counting today). Change it here.
export const UPCOMING_DAYS = 7

export const TITLE_MAX_LENGTH = 200
export const NOTES_MAX_LENGTH = 2000

export function isOpen(task) {
  return task.status !== 'completed'
}

export function isOverdue(task, today) {
  return isOpen(task) && Boolean(task.due_date) && task.due_date < today
}

// Describes where a task's due date sits relative to today.
// `days` is how far away it is (for overdue tasks: how many days late).
export function getDueState(task, today) {
  if (!isOpen(task)) return { kind: 'done' }
  if (!task.due_date) return { kind: 'none' }

  const diff = daysBetween(today, task.due_date)
  if (diff < 0) return { kind: 'overdue', days: -diff }
  if (diff === 0) return { kind: 'today', days: 0 }
  if (diff === 1) return { kind: 'tomorrow', days: 1 }
  if (diff <= UPCOMING_DAYS) return { kind: 'upcoming', days: diff }
  return { kind: 'later', days: diff }
}

// Text for the due badge, or null when there is nothing to say.
export function describeDue(dueState, dueDate, today) {
  switch (dueState.kind) {
    case 'overdue':
      return `Overdue by ${dueState.days} ${dueState.days === 1 ? 'day' : 'days'}`
    case 'today':
      return 'Due today'
    case 'tomorrow':
      return 'Due tomorrow'
    case 'upcoming':
    case 'later':
      return `Due ${formatDateShort(dueDate, today)}`
    default:
      return null
  }
}

function timeOf(timestamp) {
  const time = Date.parse(timestamp)
  return Number.isNaN(time) ? 0 : time
}

function compareTasks(a, b) {
  const aDone = !isOpen(a)
  const bDone = !isOpen(b)

  // 1. Open tasks before completed ones.
  if (aDone !== bDone) return aDone ? 1 : -1

  // Completed tasks: most recently completed first.
  if (aDone) return timeOf(b.completed_at) - timeOf(a.completed_at)

  // 2. Earlier due date first, so overdue tasks naturally come first.
  //    Tasks with no due date go last.
  if (a.due_date !== b.due_date) {
    if (!a.due_date) return 1
    if (!b.due_date) return -1
    return a.due_date < b.due_date ? -1 : 1
  }

  // 3. Same due date: High, then Medium, then Low.
  const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
  if (byPriority !== 0) return byPriority

  // 4. Still tied: oldest task first.
  return timeOf(a.created_at) - timeOf(b.created_at)
}

// Returns a NEW sorted array; the original is left untouched.
export function sortTasks(tasks) {
  return [...tasks].sort(compareTasks)
}

// Checks and cleans the add-task form. Returns { error } or { value }.
// `value` uses the database column names and is ready to insert.
export function normalizeTaskInput(form) {
  const title = (form.title ?? '').trim()
  if (!title) return { error: 'Please enter a task title.' }
  if (title.length > TITLE_MAX_LENGTH) {
    return { error: `The title is too long (maximum ${TITLE_MAX_LENGTH} characters).` }
  }

  const notes = (form.notes ?? '').trim()
  if (notes.length > NOTES_MAX_LENGTH) {
    return { error: `The notes are too long (maximum ${NOTES_MAX_LENGTH} characters).` }
  }

  if (!Object.hasOwn(PRIORITY_LABELS, form.priority)) {
    return { error: 'Please choose a priority.' }
  }

  // The date input gives "" when empty. The database needs null, not "".
  const dueDate = form.dueDate ? form.dueDate : null
  if (dueDate !== null && !isValidDateString(dueDate)) {
    return { error: 'Please enter a valid due date.' }
  }

  const subjectId = form.subjectId ? form.subjectId : null
  // A topic only makes sense inside a subject.
  const topicId = subjectId && form.topicId ? form.topicId : null

  return {
    value: {
      title,
      notes: notes === '' ? null : notes,
      priority: form.priority,
      due_date: dueDate,
      subject_id: subjectId,
      topic_id: topicId,
    },
  }
}

// ---------------------------------------------------------------------------
// Task actions (Milestone 8b)
// ---------------------------------------------------------------------------

// Error code used when an update or delete matched no row: the task was already
// deleted (for example from another device), or is not visible to this user.
export const TASK_NOT_FOUND_CODE = 'TASK_NOT_FOUND'

// The only columns the edit form owns. Status, completed_at and the planner
// columns are deliberately NOT here, so editing can never overwrite them.
const EDITABLE_FIELDS = ['title', 'notes', 'priority', 'due_date', 'subject_id', 'topic_id']

export function pickEditableFields(fields) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((name) => Object.hasOwn(fields, name)).map((name) => [name, fields[name]]),
  )
}

// The database requires: status = 'completed'  <=>  completed_at is not null.
// So a status change must ALWAYS send both columns together. This is the one
// place that builds that pair. completed_at is a real moment in time (not a
// calendar date), so a UTC ISO timestamp is the correct format here.
export function buildStatusChange(status, now = new Date()) {
  if (!Object.hasOwn(STATUS_LABELS, status)) {
    throw new Error(`Unknown task status: ${status}`)
  }
  return {
    status,
    completed_at: status === 'completed' ? now.toISOString() : null,
  }
}

// Turns a saved task into the shape the form uses (empty string instead of null).
export function taskToFormValues(task) {
  return {
    title: task.title,
    subjectId: task.subject_id ?? '',
    topicId: task.topic_id ?? '',
    priority: task.priority,
    dueDate: task.due_date ?? '',
    notes: task.notes ?? '',
  }
}

// True when saving `fields` (from normalizeTaskInput) would change nothing,
// so the app can skip a pointless request.
export function isTaskUnchanged(task, fields) {
  return (
    task.title === fields.title &&
    (task.notes ?? null) === fields.notes &&
    task.priority === fields.priority &&
    (task.due_date ?? null) === fields.due_date &&
    (task.subject_id ?? null) === fields.subject_id &&
    (task.topic_id ?? null) === fields.topic_id
  )
}
