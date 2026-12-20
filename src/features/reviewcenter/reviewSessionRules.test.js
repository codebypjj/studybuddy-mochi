import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SESSION_NOT_FOUND_CODE,
  SESSION_TITLE_MAX_LENGTH,
  formatTimeRange,
  isSessionUnchanged,
  normalizeSessionInput,
  pickSessionFields,
  sessionToFormValues,
  sortSessions,
  splitSessions,
} from './reviewSessionRules.js'

const TODAY = '2026-12-19'
let counter = 0

function mk(overrides = {}) {
  counter += 1
  return {
    id: `s${counter}`,
    session_date: TODAY,
    start_time: '09:00:00',
    end_time: '10:00:00',
    created_at: `2026-12-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}

const ids = (list) => list.map((session) => session.id)

const GOOD_FORM = {
  title: 'Financial Accounting lecture',
  subjectId: '',
  topicId: '',
  date: '2027-01-10',
  start: '09:00',
  end: '11:30',
  location: '',
  notes: '',
}

test('the not-found code is a stable string the UI can compare against', () => {
  assert.equal(SESSION_NOT_FOUND_CODE, 'REVIEW_SESSION_NOT_FOUND')
})

test('sortSessions: by date, then start time, then oldest first (mixed time formats)', () => {
  const lateSameDay = mk({ session_date: '2027-01-05', start_time: '13:00:00' })
  const earlySameDay = mk({ session_date: '2027-01-05', start_time: '09:00' })
  const earlierDay = mk({ session_date: '2027-01-04', start_time: '18:00:00' })
  const tieOlder = mk({ session_date: '2027-01-06', start_time: '09:00:00' })
  const tieNewer = mk({ session_date: '2027-01-06', start_time: '09:00:00' })
  const sorted = sortSessions([tieNewer, lateSameDay, tieOlder, earlySameDay, earlierDay])
  assert.deepEqual(ids(sorted), [
    earlierDay.id,
    earlySameDay.id,
    lateSameDay.id,
    tieOlder.id,
    tieNewer.id,
  ])
})

test('sortSessions does not change its input', () => {
  const a = mk({ session_date: '2027-01-02' })
  const b = mk({ session_date: '2027-01-01' })
  const input = [a, b]
  sortSessions(input)
  assert.deepEqual(ids(input), [a.id, b.id])
})

test('splitSessions: today counts as upcoming, soonest first', () => {
  const todaySession = mk({ session_date: TODAY, start_time: '15:00:00' })
  const todayEarlier = mk({ session_date: TODAY, start_time: '08:00:00' })
  const later = mk({ session_date: '2026-12-20' })
  const { upcoming, past } = splitSessions([later, todaySession, todayEarlier], TODAY)
  assert.deepEqual(ids(upcoming), [todayEarlier.id, todaySession.id, later.id])
  assert.deepEqual(past, [])
})

test('splitSessions: past sessions are most recent first, later start first on one day', () => {
  const old = mk({ session_date: '2026-12-01' })
  const yesterdayMorning = mk({ session_date: '2026-12-18', start_time: '08:00:00' })
  const yesterdayEvening = mk({ session_date: '2026-12-18', start_time: '18:00:00' })
  const { upcoming, past } = splitSessions([old, yesterdayMorning, yesterdayEvening], TODAY)
  assert.deepEqual(upcoming, [])
  assert.deepEqual(ids(past), [yesterdayEvening.id, yesterdayMorning.id, old.id])
})

test('splitSessions: every session lands in exactly one list', () => {
  const sessions = [
    mk({ session_date: '2026-12-18' }),
    mk({ session_date: TODAY }),
    mk({ session_date: '2026-12-20' }),
    mk({ session_date: '2025-01-01' }),
  ]
  const { upcoming, past } = splitSessions(sessions, TODAY)
  assert.equal(upcoming.length + past.length, sessions.length)
  assert.ok(upcoming.every((session) => session.session_date >= TODAY))
  assert.ok(past.every((session) => session.session_date < TODAY))
})

test('formatTimeRange drops seconds and uses an en dash', () => {
  assert.equal(formatTimeRange({ start_time: '09:00:00', end_time: '10:30:00' }), '09:00\u201310:30')
  assert.equal(formatTimeRange({ start_time: '09:00', end_time: '10:30' }), '09:00\u201310:30')
  assert.equal(formatTimeRange({ start_time: null, end_time: null }), '')
})

test('normalizeSessionInput: a minimal valid form becomes database columns', () => {
  assert.deepEqual(normalizeSessionInput(GOOD_FORM), {
    value: {
      title: 'Financial Accounting lecture',
      subject_id: null,
      topic_id: null,
      session_date: '2027-01-10',
      start_time: '09:00',
      end_time: '11:30',
      location: null,
      notes: null,
    },
  })
})

test('normalizeSessionInput trims text, drops seconds, and keeps real values', () => {
  const { value } = normalizeSessionInput({
    ...GOOD_FORM,
    title: '  Audit review  ',
    subjectId: 'subj-1',
    topicId: 'topic-1',
    start: '09:00:00',
    end: '11:30:00',
    location: ' Room 204 ',
    notes: ' Bring the handout ',
  })
  assert.equal(value.title, 'Audit review')
  assert.equal(value.subject_id, 'subj-1')
  assert.equal(value.topic_id, 'topic-1')
  assert.equal(value.start_time, '09:00')
  assert.equal(value.end_time, '11:30')
  assert.equal(value.location, 'Room 204')
  assert.equal(value.notes, 'Bring the handout')
})

test('normalizeSessionInput drops a topic that has no subject', () => {
  const { value } = normalizeSessionInput({ ...GOOD_FORM, subjectId: '', topicId: 'topic-1' })
  assert.equal(value.subject_id, null)
  assert.equal(value.topic_id, null)
})

test('normalizeSessionInput accepts a past date', () => {
  const { value } = normalizeSessionInput({ ...GOOD_FORM, date: '2026-01-01' })
  assert.equal(value.session_date, '2026-01-01')
})

test('normalizeSessionInput rejects bad input with a friendly message', () => {
  const cases = [
    [{ title: '   ' }, 'Please enter a title.'],
    [{ title: 'x'.repeat(SESSION_TITLE_MAX_LENGTH + 1) }, `The title must be ${SESSION_TITLE_MAX_LENGTH} characters or fewer.`],
    [{ date: '' }, 'Please pick a date.'],
    [{ date: '2027-02-30' }, 'Please enter a valid date.'],
    [{ start: '' }, 'Please enter a start and an end time.'],
    [{ end: '' }, 'Please enter a start and an end time.'],
    [{ start: 'abc' }, 'Please enter valid times.'],
    [{ start: '9:00' }, 'Please enter valid times.'],
    [{ start: '11:30', end: '11:30' }, 'The end time must be after the start time.'],
    [{ start: '12:00', end: '11:30' }, 'The end time must be after the start time.'],
    [{ location: 'x'.repeat(121) }, 'The location must be 120 characters or fewer.'],
    [{ notes: 'x'.repeat(1001) }, 'The notes must be 1000 characters or fewer.'],
  ]
  for (const [overrides, message] of cases) {
    assert.deepEqual(normalizeSessionInput({ ...GOOD_FORM, ...overrides }), { error: message })
  }
})

test('normalizeSessionInput: the database rules hold for EVERY time combination', () => {
  const times = ['', '08:00', '09:00', '09:00:00', '23:59', '24:00', 'abc']
  for (const start of times) {
    for (const end of times) {
      const result = normalizeSessionInput({ ...GOOD_FORM, start, end })
      if (result.value) {
        assert.ok(result.value.start_time, 'start is required')
        assert.ok(result.value.end_time, 'end is required')
        assert.ok(result.value.end_time > result.value.start_time, 'end is after start')
      }
    }
  }
})

test('pickSessionFields keeps only the eight editable columns', () => {
  const sneaky = {
    title: 'a',
    subject_id: null,
    topic_id: null,
    session_date: '2027-01-10',
    start_time: '09:00',
    end_time: '10:00',
    location: null,
    notes: null,
    id: 'other-id',
    user_id: 'someone-else',
    created_at: '2020-01-01T00:00:00Z',
  }
  const picked = pickSessionFields(sneaky)
  assert.deepEqual(Object.keys(picked).sort(), [
    'end_time',
    'location',
    'notes',
    'session_date',
    'start_time',
    'subject_id',
    'title',
    'topic_id',
  ])
  assert.equal(picked.subject_id, null)
})

test('pickSessionFields passes a normalized payload through unchanged', () => {
  const { value } = normalizeSessionInput(GOOD_FORM)
  assert.deepEqual(pickSessionFields(value), value)
})

test('sessionToFormValues turns nulls into empty strings and drops seconds', () => {
  const session = mk({
    title: 'Lecture',
    subject_id: null,
    topic_id: null,
    session_date: '2027-01-10',
    start_time: '09:00:00',
    end_time: '11:30:00',
    location: null,
    notes: null,
  })
  assert.deepEqual(sessionToFormValues(session), {
    title: 'Lecture',
    subjectId: '',
    topicId: '',
    date: '2027-01-10',
    start: '09:00',
    end: '11:30',
    location: '',
    notes: '',
  })
})

test('round trip: opening the edit form and saving untouched changes nothing', () => {
  const session = mk({
    title: 'Lecture',
    subject_id: 'subj-1',
    topic_id: 'topic-1',
    session_date: '2027-01-10',
    start_time: '09:00:00',
    end_time: '11:30:00',
    location: 'Room 204',
    notes: 'Bring the handout',
  })
  const { value } = normalizeSessionInput(sessionToFormValues(session))
  assert.equal(isSessionUnchanged(session, value), true)
})

test('isSessionUnchanged notices a change in each editable field', () => {
  const session = mk({
    title: 'Lecture',
    subject_id: 'subj-1',
    topic_id: 'topic-1',
    session_date: '2027-01-10',
    start_time: '09:00:00',
    end_time: '11:30:00',
    location: 'Room 204',
    notes: 'Bring the handout',
  })
  const base = sessionToFormValues(session)
  const edits = [
    { title: 'Lecture 2' },
    { subjectId: '', topicId: '' },
    { topicId: '' },
    { date: '2027-01-11' },
    { start: '08:00' },
    { end: '12:00' },
    { location: '' },
    { notes: '' },
  ]
  for (const edit of edits) {
    const { value } = normalizeSessionInput({ ...base, ...edit })
    assert.equal(isSessionUnchanged(session, value), false, JSON.stringify(edit))
  }
})

test('isSessionUnchanged treats trimmed-identical text as unchanged', () => {
  const session = mk({
    title: 'Lecture',
    subject_id: null,
    topic_id: null,
    location: null,
    notes: null,
  })
  const form = { ...sessionToFormValues(session), title: '  Lecture  ', notes: '   ' }
  const { value } = normalizeSessionInput(form)
  assert.equal(isSessionUnchanged(session, value), true)
})
