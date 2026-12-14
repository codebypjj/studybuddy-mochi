// Pure filtering and summary logic for the task list: no React, no Supabase.
// Filtering happens in the browser, on tasks that are already loaded.

import { daysBetween } from '../../lib/dates.js'
import { UPCOMING_DAYS, getDueState, isOverdue } from './taskRules.js'

// "Open" (To Do + In Progress) is the default, so the only tasks hidden at first
// are the finished ones. Overdue tasks are open, so they are never hidden by default.
export const DEFAULT_FILTERS = Object.freeze({
  status: 'open',
  priority: 'all',
  subject: 'all',
  due: 'all',
})

export const STATUS_FILTER_OPTIONS = [
  { value: 'open', label: 'Open (To Do + In Progress)' },
  { value: 'all', label: 'All statuses' },
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
]

export const PRIORITY_FILTER_OPTIONS = [
  { value: 'all', label: 'All priorities' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export const DUE_FILTER_OPTIONS = [
  { value: 'all', label: 'Any due date' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'week', label: `Upcoming (next ${UPCOMING_DAYS} days)` },
  { value: 'none', label: 'No due date' },
]

// Which due-date filter each summary chip applies.
export const SUMMARY_TO_DUE_FILTER = {
  overdue: 'overdue',
  dueToday: 'today',
  upcoming: 'week',
}

// A filter value we do not recognise must never hide tasks, so unknown means "no filter".
function matchesStatus(task, status) {
  switch (status) {
    case 'open':
      return task.status !== 'completed'
    case 'todo':
    case 'in_progress':
    case 'completed':
      return task.status === status
    default:
      return true
  }
}

function matchesPriority(task, priority) {
  switch (priority) {
    case 'low':
    case 'medium':
    case 'high':
      return task.priority === priority
    default:
      return true
  }
}

// subject: 'all', 'none' (tasks without a subject), or a subject id.
function matchesSubject(task, subject) {
  if (subject === 'all') return true
  if (subject === 'none') return !task.subject_id
  return task.subject_id === subject
}

// "Overdue" only ever means unfinished tasks. The other date filters look at the
// date itself, so with Status set to All you can also see what you finished that day.
function matchesDue(task, due, today) {
  switch (due) {
    case 'overdue':
      return isOverdue(task, today)
    case 'today':
      return task.due_date === today
    case 'week': {
      if (!task.due_date) return false
      const days = daysBetween(today, task.due_date)
      return days >= 1 && days <= UPCOMING_DAYS
    }
    case 'none':
      return !task.due_date
    default:
      return true
  }
}

export function taskMatchesFilters(task, filters, today) {
  return (
    matchesStatus(task, filters.status) &&
    matchesPriority(task, filters.priority) &&
    matchesSubject(task, filters.subject) &&
    matchesDue(task, filters.due, today)
  )
}

// Returns a NEW array in the original order; the input is left untouched.
export function filterTasks(tasks, filters, today) {
  return tasks.filter((task) => taskMatchesFilters(task, filters, today))
}

// Counts for the summary strip. Always computed from ALL tasks (never from the
// filtered list), and only unfinished tasks count: finishing a task removes it.
export function summarizeTasks(tasks, today) {
  const summary = { overdue: 0, dueToday: 0, upcoming: 0 }

  for (const task of tasks) {
    const { kind } = getDueState(task, today)
    if (kind === 'overdue') summary.overdue += 1
    else if (kind === 'today') summary.dueToday += 1
    else if (kind === 'tomorrow' || kind === 'upcoming') summary.upcoming += 1
  }

  return summary
}

export function countActiveFilters(filters) {
  return Object.keys(DEFAULT_FILTERS).filter((key) => filters[key] !== DEFAULT_FILTERS[key]).length
}

export function filtersAreDefault(filters) {
  return countActiveFilters(filters) === 0
}
