import { addDays, isValidDateString } from '../../lib/dates.js'
import { isOpen } from './taskRules.js'

// Only unfinished tasks (To Do, In Progress) can be rescheduled.
export function canReschedule(task) {
  return isOpen(task)
}

// Quick buttons shown in the reschedule panel.
export function getQuickReschedules(today) {
  return [
    { key: 'today', label: 'Today', date: today },
    { key: 'tomorrow', label: 'Tomorrow', date: addDays(today, 1) },
  ]
}

// Returns { value } when the date is fine, or { error } with a friendly message.
// Dates are YYYY-MM-DD strings, so plain string comparison is correct.
export function validateRescheduleDate(dateString, today) {
  if (!dateString) return { error: 'Please pick a date.' }
  if (!isValidDateString(dateString)) return { error: 'Please enter a valid date.' }
  if (dateString < today) return { error: 'Pick today or a later date.' }
  return { value: dateString }
}
