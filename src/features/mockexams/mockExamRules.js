import { isValidDateString } from '../../lib/dates.js'

// Pure rules for mock exam scores. Scores have at most two decimals (numeric(7,2)),
// so all comparisons use whole hundredths and never suffer floating point drift.

export const MOCK_NOTES_MAX_LENGTH = 1000

const SCORE_FORMAT = /^\d{1,5}(\.\d{1,2})?$/

const toHundredths = (value) => Math.round(Number(value) * 100)

// True when score / total is at least `percent`, using the exact, unrounded result.
export function isAtLeast(exam, percent) {
  return toHundredths(exam.score) * 100 >= percent * toHundredths(exam.total_possible)
}

// Percentage cut (not rounded) to one decimal, in tenths: 79.96% gives 799.
function percentTenths(exam) {
  return Math.floor((toHundredths(exam.score) * 1000) / toHundredths(exam.total_possible))
}

export function formatPercent(exam) {
  return `${percentTenths(exam) / 10}%`
}

// The exam taken just before this one, in the same subject and with the same scope:
// a topic exam compares with that topic, a whole-subject exam with whole-subject ones.
export function findPreviousExam(exam, exams) {
  const order = (a, b) =>
    a.exam_date.localeCompare(b.exam_date) ||
    String(a.created_at).localeCompare(String(b.created_at))

  const earlier = exams.filter(
    (other) =>
      other.id !== exam.id &&
      other.subject_id === exam.subject_id &&
      (other.topic_id ?? null) === (exam.topic_id ?? null) &&
      order(other, exam) < 0,
  )
  return earlier.sort(order).at(-1) ?? null
}

// Change in percentage points, matching the two percentages shown on screen.
export function getChange(exam, previous) {
  if (!previous) return null
  return (percentTenths(exam) - percentTenths(previous)) / 10
}

// Returns { value } (database columns) or { error }. `today` is "YYYY-MM-DD".
export function normalizeMockExamInput(form, today) {
  if (!form.subjectId) return { error: 'Please choose a subject.' }

  const date = form.date ?? ''
  if (!date) return { error: 'Please pick a date.' }
  if (!isValidDateString(date)) return { error: 'Please enter a valid date.' }
  if (date > today) return { error: "The exam date can't be in the future." }

  const score = String(form.score ?? '').trim()
  const total = String(form.total ?? '').trim()
  if (!score || !total) return { error: 'Please enter your score and the total.' }
  if (!SCORE_FORMAT.test(score) || !SCORE_FORMAT.test(total)) {
    return { error: 'Scores must be numbers up to 99999.99, with at most two decimals.' }
  }
  if (Number(total) <= 0) return { error: 'The total must be more than zero.' }
  if (Number(score) > Number(total)) {
    return { error: "The score can't be higher than the total." }
  }

  const notes = (form.notes ?? '').trim()
  if (notes.length > MOCK_NOTES_MAX_LENGTH) {
    return { error: `The notes must be ${MOCK_NOTES_MAX_LENGTH} characters or fewer.` }
  }

  return {
    value: {
      subject_id: form.subjectId,
      topic_id: form.topicId || null,
      exam_date: date,
      score: Number(score),
      total_possible: Number(total),
      notes: notes || null,
    },
  }
}

export const MOCK_EXAM_NOT_FOUND_CODE = 'MOCK_EXAM_NOT_FOUND'
export const MOCK_EXAM_SAVED_NOT_LOADED_CODE = 'MOCK_EXAM_SAVED_NOT_LOADED'
