import { isValidDateString } from '../../lib/dates.js'
import { normalizeTime } from '../tasks/plannerRules.js'

// Pure rules for official review-center sessions. These are NOT tasks: no status,
// no priority, no checkbox. Date, start time and end time are all required, and the
// database also requires the end to be after the start.

export const SESSION_TITLE_MAX_LENGTH = 120
export const SESSION_LOCATION_MAX_LENGTH = 120
export const SESSION_NOTES_MAX_LENGTH = 1000
export const SESSION_NOT_FOUND_CODE = 'REVIEW_SESSION_NOT_FOUND'

function compareText(a, b) {
  if (a < b) return -1
  if (a > b) return 1
  return 0
}

// Earliest date first, then earliest start time, then oldest entry.
function compareAscending(a, b) {
  return (
    compareText(a.session_date, b.session_date) ||
    compareText(normalizeTime(a.start_time) ?? '', normalizeTime(b.start_time) ?? '') ||
    compareText(a.created_at ?? '', b.created_at ?? '')
  )
}

export function sortSessions(sessions) {
  return [...sessions].sort(compareAscending)
}

// Upcoming = today or later, soonest first. Past = before today, most recent first.
// The split is by date only. The input array is not changed.
export function splitSessions(sessions, today) {
  const upcoming = sessions.filter((session) => session.session_date >= today)
  const past = sessions.filter((session) => session.session_date < today)
  return {
    upcoming: upcoming.sort(compareAscending),
    past: past.sort((a, b) => compareAscending(b, a)),
  }
}

// "09:00\u201310:30", for display.
export function formatTimeRange(session) {
  const start = normalizeTime(session.start_time)
  const end = normalizeTime(session.end_time)
  return start && end ? `${start}\u2013${end}` : ''
}

// Checks what the person typed in the form. Returns { value } (database columns) or
// { error } with a friendly message. Empty optional fields become null, and a topic
// without a subject is dropped, because the database would reject it.
export function normalizeSessionInput(form) {
  const title = (form.title ?? '').trim()
  if (!title) return { error: 'Please enter a title.' }
  if (title.length > SESSION_TITLE_MAX_LENGTH) {
    return { error: `The title must be ${SESSION_TITLE_MAX_LENGTH} characters or fewer.` }
  }

  const date = form.date ?? ''
  if (!date) return { error: 'Please pick a date.' }
  if (!isValidDateString(date)) return { error: 'Please enter a valid date.' }

  if (!form.start || !form.end) return { error: 'Please enter a start and an end time.' }
  const startTime = normalizeTime(form.start)
  const endTime = normalizeTime(form.end)
  if (!startTime || !endTime) return { error: 'Please enter valid times.' }
  if (endTime <= startTime) return { error: 'The end time must be after the start time.' }

  const location = (form.location ?? '').trim()
  if (location.length > SESSION_LOCATION_MAX_LENGTH) {
    return { error: `The location must be ${SESSION_LOCATION_MAX_LENGTH} characters or fewer.` }
  }
  const notes = (form.notes ?? '').trim()
  if (notes.length > SESSION_NOTES_MAX_LENGTH) {
    return { error: `The notes must be ${SESSION_NOTES_MAX_LENGTH} characters or fewer.` }
  }

  const subjectId = form.subjectId || null
  const topicId = subjectId ? form.topicId || null : null

  return {
    value: {
      title,
      subject_id: subjectId,
      topic_id: topicId,
      session_date: date,
      start_time: startTime,
      end_time: endTime,
      location: location || null,
      notes: notes || null,
    },
  }
}

// The only columns an update may write. Anything else in the object is dropped,
// so a save can never touch id, user_id or created_at. Explicit nulls are kept.
const EDITABLE_FIELDS = [
  'title',
  'subject_id',
  'topic_id',
  'session_date',
  'start_time',
  'end_time',
  'location',
  'notes',
]

export function pickSessionFields(fields) {
  return Object.fromEntries(
    EDITABLE_FIELDS.filter((key) => key in fields).map((key) => [key, fields[key]]),
  )
}

// Values for the edit form, from a session row.
export function sessionToFormValues(session) {
  return {
    title: session.title ?? '',
    subjectId: session.subject_id ?? '',
    topicId: session.topic_id ?? '',
    date: session.session_date ?? '',
    start: normalizeTime(session.start_time) ?? '',
    end: normalizeTime(session.end_time) ?? '',
    location: session.location ?? '',
    notes: session.notes ?? '',
  }
}

// True when saving these fields would not change the session, so no request is needed.
export function isSessionUnchanged(session, fields) {
  return (
    session.title === fields.title &&
    (session.subject_id ?? null) === fields.subject_id &&
    (session.topic_id ?? null) === fields.topic_id &&
    session.session_date === fields.session_date &&
    (normalizeTime(session.start_time) ?? null) === fields.start_time &&
    (normalizeTime(session.end_time) ?? null) === fields.end_time &&
    (session.location ?? null) === fields.location &&
    (session.notes ?? null) === fields.notes
  )
}

// Every session on one date, earliest start first. Used by the Planner views.
// The input array is not changed.
export function getSessionsForDate(sessions, date) {
  return sortSessions(sessions.filter((session) => session.session_date === date))
}
