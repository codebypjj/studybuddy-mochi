import { addDays, isValidDateString } from '../../lib/dates.js'
import { isOpen } from './taskRules.js'

// Pure Planner rules. The Planner only ever deals with planned_date, planned_start
// and planned_end. due_date is the deadline and is never changed here.

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/

function compareText(a, b) {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

function priorityRank(task) {
  return PRIORITY_RANK[task.priority] ?? 3
}

// Postgres returns "09:00:00"; <input type="time"> uses "09:00". Everything in the
// app uses "HH:MM" so comparing and sorting always compare like with like.
export function normalizeTime(value) {
  const match = TIME_PATTERN.exec(value ?? '')
  if (!match) return null
  if (Number(match[1]) > 23 || Number(match[2]) > 59) return null
  return `${match[1]}:${match[2]}`
}

// Open tasks first, then done. Timed tasks by start time, then untimed ones.
// Ties: High, Medium, Low, then oldest first. The input array is not changed.
export function sortPlanned(tasks) {
  return [...tasks].sort((a, b) => {
    const doneDiff = Number(!isOpen(a)) - Number(!isOpen(b))
    if (doneDiff) return doneDiff

    const aStart = normalizeTime(a.planned_start)
    const bStart = normalizeTime(b.planned_start)
    if (aStart && !bStart) return -1
    if (!aStart && bStart) return 1
    if (aStart && bStart && aStart !== bStart) return compareText(aStart, bStart)

    const priorityDiff = priorityRank(a) - priorityRank(b)
    if (priorityDiff) return priorityDiff

    return compareText(a.created_at ?? '', b.created_at ?? '')
  })
}

// Everything planned for one day, including finished tasks (shown as done).
export function getTasksForDate(tasks, date) {
  return sortPlanned(tasks.filter((task) => task.planned_date === date))
}

// Unfinished tasks whose planned day has passed. They stay visible until moved.
export function getCarriedOver(tasks, today) {
  const late = tasks.filter(
    (task) => isOpen(task) && task.planned_date && task.planned_date < today,
  )
  // Array.sort is stable, so the order from sortPlanned holds within the same day.
  return sortPlanned(late).sort((a, b) => compareText(a.planned_date, b.planned_date))
}

// Unfinished tasks with no planned date: soonest deadline first, undated last.
export function getNeedsPlan(tasks) {
  return tasks
    .filter((task) => isOpen(task) && !task.planned_date)
    .sort((a, b) => {
      if (a.due_date && !b.due_date) return -1
      if (!a.due_date && b.due_date) return 1
      if (a.due_date && b.due_date && a.due_date !== b.due_date) {
        return compareText(a.due_date, b.due_date)
      }
      const priorityDiff = priorityRank(a) - priorityRank(b)
      if (priorityDiff) return priorityDiff
      return compareText(a.created_at ?? '', b.created_at ?? '')
    })
}

// The seven dates of a week, starting from the given Monday.
export function getWeekDays(weekStart) {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
}

export function getWeekPlan(tasks, weekStart) {
  return getWeekDays(weekStart).map((date) => ({
    date,
    tasks: getTasksForDate(tasks, date),
  }))
}

// The only shape ever sent to the database for a plan: exactly these three columns.
// The database rejects times without a date, and a start without an end (or the
// reverse), so this function makes those combinations impossible to build.
export function buildPlanChange(date, start, end) {
  if (!date) {
    return { planned_date: null, planned_start: null, planned_end: null }
  }
  const startTime = normalizeTime(start)
  const endTime = normalizeTime(end)
  if (!startTime || !endTime) {
    return { planned_date: date, planned_start: null, planned_end: null }
  }
  return { planned_date: date, planned_start: startTime, planned_end: endTime }
}

// Checks what the person typed. Returns { value } (the three columns) or { error }.
// An empty date with empty times is valid: it clears the plan.
export function validatePlanInput({ date, start, end }) {
  const hasStart = Boolean(start)
  const hasEnd = Boolean(end)

  if (!date) {
    if (hasStart || hasEnd) return { error: 'Pick a date before adding times.' }
    return { value: buildPlanChange(null, null, null) }
  }
  if (!isValidDateString(date)) return { error: 'Please enter a valid date.' }
  if (hasStart !== hasEnd) {
    return { error: 'Enter both a start and an end time, or leave both empty.' }
  }
  if (!hasStart) return { value: buildPlanChange(date, null, null) }

  const startTime = normalizeTime(start)
  const endTime = normalizeTime(end)
  if (!startTime || !endTime) return { error: 'Please enter valid times.' }
  if (endTime <= startTime) return { error: 'The end time must be after the start time.' }

  return { value: buildPlanChange(date, startTime, endTime) }
}

// Values for the plan form, from a task row.
export function planToFormValues(task) {
  return {
    date: task.planned_date ?? '',
    start: normalizeTime(task.planned_start) ?? '',
    end: normalizeTime(task.planned_end) ?? '',
  }
}

// True when saving this change would not change the task, so no request is needed.
export function isPlanUnchanged(task, change) {
  return (
    (task.planned_date ?? null) === change.planned_date &&
    (normalizeTime(task.planned_start) ?? null) === change.planned_start &&
    (normalizeTime(task.planned_end) ?? null) === change.planned_end
  )
}

// A soft warning only. Planning after the deadline is allowed.
export function getPlanWarning(task, plannedDate) {
  if (!plannedDate || !task.due_date) return null
  return plannedDate > task.due_date ? 'This is after the due date.' : null
}

// The only columns the Planner may write. Anything else in the object is dropped,
// so a plan change can never touch status, due_date, title, and so on.
const PLAN_FIELDS = ['planned_date', 'planned_start', 'planned_end']

export function pickPlanFields(change) {
  return Object.fromEntries(PLAN_FIELDS.filter((key) => key in change).map((key) => [key, change[key]]))
}
