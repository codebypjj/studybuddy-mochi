import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PAUSED_STALE_AFTER_SECONDS,
  RUNNING_STALE_AFTER_SECONDS,
  STUDY_NOTES_MAX_LENGTH,
  STUDY_SESSION_CHANGED_CODE,
  STUDY_SESSION_NOT_FOUND_CODE,
  buildPause,
  buildResume,
  buildStart,
  buildStop,
  findUnfinished,
  formatClock,
  formatDuration,
  getElapsedSeconds,
  isUnfinished,
  needsAttention,
  normalizeManualInput,
  safeNowMs,
} from './timerRules.js'

const T0 = Date.parse('2026-12-20T01:00:00Z')
const SEC = 1000
const HOUR = 3600 * SEC
const iso = (ms) => new Date(ms).toISOString()

function runningSession(overrides = {}) {
  return {
    id: 'a',
    subject_id: 's1',
    topic_id: null,
    source: 'timer',
    status: 'running',
    started_at: iso(T0),
    resumed_at: iso(T0),
    ended_at: null,
    accumulated_seconds: 0,
    ...overrides,
  }
}

function pausedSession(overrides = {}) {
  return runningSession({ status: 'paused', resumed_at: null, accumulated_seconds: 600, ...overrides })
}

function completedSession(overrides = {}) {
  return runningSession({
    status: 'completed',
    resumed_at: null,
    ended_at: iso(T0 + HOUR),
    accumulated_seconds: 3600,
    ...overrides,
  })
}

// The same rules the database enforces on study_sessions.
function satisfiesDbRules(row) {
  const started = Date.parse(row.started_at)
  const resumed = row.resumed_at ? Date.parse(row.resumed_at) : null
  const ended = row.ended_at ? Date.parse(row.ended_at) : null
  if (!Number.isInteger(row.accumulated_seconds) || row.accumulated_seconds < 0) return false
  if (row.status === 'running' && !(resumed !== null && ended === null)) return false
  if (row.status === 'paused' && !(resumed === null && ended === null)) return false
  if (row.status === 'completed' && !(resumed === null && ended !== null)) return false
  if (row.source === 'manual' && !(row.status === 'completed' && row.accumulated_seconds > 0)) {
    return false
  }
  if (ended !== null && ended < started) return false
  if (resumed !== null && resumed < started) return false
  return true
}

test('the error codes are stable strings the UI can compare against', () => {
  assert.equal(STUDY_SESSION_CHANGED_CODE, 'STUDY_SESSION_CHANGED')
  assert.equal(STUDY_SESSION_NOT_FOUND_CODE, 'STUDY_SESSION_NOT_FOUND')
})

test('isUnfinished and findUnfinished only match running or paused sessions', () => {
  assert.equal(isUnfinished(runningSession()), true)
  assert.equal(isUnfinished(pausedSession()), true)
  assert.equal(isUnfinished(completedSession()), false)
  const paused = pausedSession({ id: 'p' })
  assert.equal(findUnfinished([completedSession(), paused]).id, 'p')
  assert.equal(findUnfinished([completedSession()]), null)
  assert.equal(findUnfinished([]), null)
})

test('getElapsedSeconds: a running session adds the time since it was resumed', () => {
  assert.equal(getElapsedSeconds(runningSession(), T0 + 90 * SEC), 90)
  assert.equal(getElapsedSeconds(runningSession({ accumulated_seconds: 100 }), T0 + 90_900), 190)
})

test('getElapsedSeconds: a tab that slept for hours still shows the true elapsed time', () => {
  const session = runningSession({ accumulated_seconds: 600 })
  assert.equal(getElapsedSeconds(session, T0 + 3 * HOUR), 600 + 3 * 3600)
})

test('getElapsedSeconds: never negative, and partial seconds are not counted', () => {
  assert.equal(getElapsedSeconds(runningSession(), T0 - 5 * SEC), 0)
  assert.equal(getElapsedSeconds(runningSession(), T0 + 999), 0)
  assert.equal(getElapsedSeconds(runningSession(), T0 + 1000), 1)
})

test('getElapsedSeconds: paused and completed sessions show their saved total', () => {
  assert.equal(getElapsedSeconds(pausedSession(), T0 + 99 * HOUR), 600)
  assert.equal(getElapsedSeconds(completedSession(), T0 + 99 * HOUR), 3600)
})

test('safeNowMs never goes earlier than a time already saved on the row', () => {
  const session = runningSession({ resumed_at: iso(T0 + 10 * SEC) })
  assert.equal(safeNowMs(session, T0), T0 + 10 * SEC)
  assert.equal(safeNowMs(session, T0 + 60 * SEC), T0 + 60 * SEC)
})

test('buildStart makes exactly the columns of a new running session', () => {
  const { value } = buildStart('s1', 't1', T0)
  assert.deepEqual(Object.keys(value).sort(), [
    'accumulated_seconds',
    'resumed_at',
    'source',
    'started_at',
    'status',
    'subject_id',
    'topic_id',
  ])
  assert.deepEqual(value, {
    subject_id: 's1',
    topic_id: 't1',
    source: 'timer',
    status: 'running',
    started_at: iso(T0),
    resumed_at: iso(T0),
    accumulated_seconds: 0,
  })
  assert.equal(buildStart('s1', '', T0).value.topic_id, null)
})

test('buildStart needs a subject', () => {
  assert.deepEqual(buildStart('', null, T0), { error: 'Please choose a subject.' })
  assert.deepEqual(buildStart(null, null, T0), { error: 'Please choose a subject.' })
})

test('buildPause saves the time studied so far and guards on the running state', () => {
  const session = runningSession({ accumulated_seconds: 120 })
  assert.deepEqual(buildPause(session, T0 + 300 * SEC), {
    value: { status: 'paused', resumed_at: null, accumulated_seconds: 420 },
    guard: { status: 'running', resumed_at: session.resumed_at },
  })
})

test('buildPause with a device clock that is behind adds nothing and never goes negative', () => {
  const session = runningSession({ accumulated_seconds: 120 })
  assert.equal(buildPause(session, T0 - 50 * SEC).value.accumulated_seconds, 120)
})

test('buildPause only works on a running session', () => {
  assert.deepEqual(buildPause(pausedSession(), T0), { error: 'This session is not running.' })
  assert.deepEqual(buildPause(completedSession(), T0), { error: 'This session is not running.' })
})

test('buildResume sets a new resume time and guards on the paused state', () => {
  const session = pausedSession()
  assert.deepEqual(buildResume(session, T0 + 1000 * SEC), {
    value: { status: 'running', resumed_at: iso(T0 + 1000 * SEC) },
    guard: { status: 'paused', accumulated_seconds: 600 },
  })
})

test('buildResume with a clock that is behind never writes a time before the start', () => {
  const { value } = buildResume(pausedSession(), T0 - 100 * SEC)
  assert.equal(value.resumed_at, iso(T0))
})

test('buildResume only works on a paused session', () => {
  assert.deepEqual(buildResume(runningSession(), T0), { error: 'This session is not paused.' })
  assert.deepEqual(buildResume(completedSession(), T0), { error: 'This session is not paused.' })
})

test('buildStop on a running session adds the time since the last resume', () => {
  const session = runningSession({ accumulated_seconds: 100 })
  assert.deepEqual(buildStop(session, T0 + 500 * SEC), {
    value: {
      status: 'completed',
      resumed_at: null,
      ended_at: iso(T0 + 500 * SEC),
      accumulated_seconds: 600,
    },
    guard: { status: 'running', resumed_at: session.resumed_at },
  })
  const early = buildStop(session, T0 + 500 * SEC, T0 + 200 * SEC)
  assert.equal(early.value.accumulated_seconds, 300)
  assert.equal(early.value.ended_at, iso(T0 + 200 * SEC))
})

test('buildStop on a running session rejects a bad end time', () => {
  const session = runningSession()
  assert.deepEqual(buildStop(session, T0 + 500 * SEC, T0 - SEC), {
    error: "The end time can't be before the session was last resumed.",
  })
  assert.deepEqual(buildStop(session, T0 + 500 * SEC, T0 + 501 * SEC), {
    error: "The end time can't be in the future.",
  })
  assert.deepEqual(buildStop(session, T0 + 500 * SEC, Number.NaN), {
    error: 'Please enter a valid end time.',
  })
})

test('buildStop on a paused session keeps the saved total and lets her choose the end', () => {
  const session = pausedSession()
  assert.deepEqual(buildStop(session, T0 + 5000 * SEC), {
    value: {
      status: 'completed',
      resumed_at: null,
      ended_at: iso(T0 + 5000 * SEC),
      accumulated_seconds: 600,
    },
    guard: { status: 'paused', accumulated_seconds: 600 },
  })
  assert.equal(buildStop(session, T0 + 5000 * SEC, T0 + 700 * SEC).value.ended_at, iso(T0 + 700 * SEC))
})

test('buildStop rejects finished sessions, and a paused end before the start', () => {
  assert.deepEqual(buildStop(completedSession(), T0 + HOUR), {
    error: 'This session has already finished.',
  })
  assert.deepEqual(buildStop(pausedSession(), T0 + 5000 * SEC, T0 - SEC), {
    error: "The end time can't be before the session started.",
  })
})

test('round trip: start, pause, resume and stop add up the active time only', () => {
  const start = buildStart('s1', null, T0).value
  const afterStart = { id: 'a', ...start }
  assert.equal(getElapsedSeconds(afterStart, T0 + 600 * SEC), 600)

  const afterPause = { ...afterStart, ...buildPause(afterStart, T0 + 600 * SEC).value }
  assert.equal(getElapsedSeconds(afterPause, T0 + 900 * SEC), 600)

  const afterResume = { ...afterPause, ...buildResume(afterPause, T0 + 1000 * SEC).value }
  assert.equal(getElapsedSeconds(afterResume, T0 + 1300 * SEC), 900)

  const afterStop = { ...afterResume, ...buildStop(afterResume, T0 + 1300 * SEC).value }
  assert.equal(afterStop.status, 'completed')
  assert.equal(afterStop.accumulated_seconds, 900)
  assert.equal(getElapsedSeconds(afterStop, T0 + 99 * HOUR), 900)
})

test('INVARIANT: every row the timer builds satisfies the database rules, for any clock', () => {
  const offsets = [-3600, -1, 0, 1, 59, 3600, 3 * 86400].map((seconds) => T0 + seconds * SEC)

  for (const now of offsets) {
    assert.ok(satisfiesDbRules(buildStart('s1', null, now).value), 'start')

    const running = runningSession({ accumulated_seconds: 100 })
    const paused = pausedSession()

    const pause = buildPause(running, now)
    assert.ok(satisfiesDbRules({ ...running, ...pause.value }), 'pause')

    const resume = buildResume(paused, now)
    assert.ok(satisfiesDbRules({ ...paused, ...resume.value }), 'resume')

    for (const session of [running, paused]) {
      const stop = buildStop(session, now)
      assert.ok(stop.value, 'default stop always works')
      assert.ok(satisfiesDbRules({ ...session, ...stop.value }), 'stop')

      for (const end of [T0 - HOUR, T0, T0 + 30 * SEC, now]) {
        const explicit = buildStop(session, now, end)
        if (explicit.value) {
          assert.ok(satisfiesDbRules({ ...session, ...explicit.value }), 'stop with chosen end')
        }
      }
    }
  }
})

test('needsAttention flags only forgotten unfinished sessions', () => {
  const running = runningSession()
  const justUnder = T0 + RUNNING_STALE_AFTER_SECONDS * SEC - SEC
  assert.equal(needsAttention(running, justUnder), false)
  assert.equal(needsAttention(running, justUnder + SEC), true)

  const paused = pausedSession()
  const pausedUnder = T0 + PAUSED_STALE_AFTER_SECONDS * SEC - SEC
  assert.equal(needsAttention(paused, pausedUnder), false)
  assert.equal(needsAttention(paused, pausedUnder + SEC), true)

  assert.equal(needsAttention(completedSession(), T0 + 99 * HOUR), false)
})

const local = (year, month, day, hour, minute) =>
  new Date(year, month - 1, day, hour, minute).getTime()

const MANUAL_NOW = local(2027, 1, 10, 18, 0)
const GOOD_MANUAL = {
  subjectId: 's1',
  topicId: '',
  date: '2027-01-10',
  start: '09:00',
  end: '10:30',
  notes: '',
}

test('normalizeManualInput builds a completed manual session from local times', () => {
  const result = normalizeManualInput(GOOD_MANUAL, MANUAL_NOW)
  assert.deepEqual(result, {
    value: {
      subject_id: 's1',
      topic_id: null,
      source: 'manual',
      status: 'completed',
      started_at: iso(local(2027, 1, 10, 9, 0)),
      resumed_at: null,
      ended_at: iso(local(2027, 1, 10, 10, 30)),
      accumulated_seconds: 5400,
      notes: null,
    },
  })
  assert.ok(satisfiesDbRules(result.value))
})

test('normalizeManualInput rejects bad input with a friendly message', () => {
  const cases = [
    [{ subjectId: '' }, 'Please choose a subject.'],
    [{ date: '' }, 'Please pick a date.'],
    [{ date: '2027-02-30' }, 'Please enter a valid date.'],
    [{ start: '' }, 'Please enter a start and an end time.'],
    [{ end: '' }, 'Please enter a start and an end time.'],
    [{ start: 'abc' }, 'Please enter valid times.'],
    [{ start: '10:30', end: '10:30' }, 'The end time must be after the start time.'],
    [{ start: '11:00', end: '10:30' }, 'The end time must be after the start time.'],
  ]
  for (const [overrides, message] of cases) {
    assert.deepEqual(normalizeManualInput({ ...GOOD_MANUAL, ...overrides }, MANUAL_NOW), {
      error: message,
    })
  }
})

test('normalizeManualInput: a session may end exactly now but not later', () => {
  const endsAt = local(2027, 1, 10, 10, 30)
  assert.ok(normalizeManualInput(GOOD_MANUAL, endsAt).value)
  assert.deepEqual(normalizeManualInput(GOOD_MANUAL, endsAt - 60 * SEC), {
    error: "A study session can't end in the future.",
  })
})

test('normalizeManualInput trims notes, keeps a topic, and limits the notes length', () => {
  const { value } = normalizeManualInput(
    { ...GOOD_MANUAL, topicId: 't1', notes: '  Did the reviewer  ' },
    MANUAL_NOW,
  )
  assert.equal(value.notes, 'Did the reviewer')
  assert.equal(value.topic_id, 't1')
  assert.deepEqual(
    normalizeManualInput({ ...GOOD_MANUAL, notes: 'x'.repeat(STUDY_NOTES_MAX_LENGTH + 1) }, MANUAL_NOW),
    { error: `The notes must be ${STUDY_NOTES_MAX_LENGTH} characters or fewer.` },
  )
})

test('formatClock shows HH:MM:SS, never negative, with uncapped hours', () => {
  assert.equal(formatClock(0), '00:00:00')
  assert.equal(formatClock(59), '00:00:59')
  assert.equal(formatClock(3661), '01:01:01')
  assert.equal(formatClock(360000), '100:00:00')
  assert.equal(formatClock(-5), '00:00:00')
  assert.equal(formatClock(61.9), '00:01:01')
})

test('formatDuration shows seconds, minutes, or hours and minutes', () => {
  assert.equal(formatDuration(0), '0s')
  assert.equal(formatDuration(45), '45s')
  assert.equal(formatDuration(60), '1m')
  assert.equal(formatDuration(3599), '59m')
  assert.equal(formatDuration(3600), '1h 00m')
  assert.equal(formatDuration(3900), '1h 05m')
  assert.equal(formatDuration(-1), '0s')
})
