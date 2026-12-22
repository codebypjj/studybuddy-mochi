import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarizeStudyTime } from './totalsRules.js'

// Built from local date parts, so the tests pass in any time zone.
// Wednesday, December 2, 2026: the week began Monday, November 30.
const NOW = new Date(2026, 11, 2, 12, 0).getTime()

function done(month, day, seconds, subject = 'a', hour = 9) {
  return {
    status: 'completed',
    subject_id: subject,
    started_at: new Date(2026, month - 1, day, hour, 0).toISOString(),
    accumulated_seconds: seconds,
  }
}

test('totals: today, this week and this month', () => {
  const result = summarizeStudyTime([done(12, 2, 10), done(12, 1, 20), done(11, 30, 40)], NOW)
  assert.equal(result.today, 10)
  assert.equal(result.week, 70) // includes Monday, which is in November
  assert.equal(result.month, 30)
})

test('totals: last week, last month and unfinished sessions are left out', () => {
  const running = { ...done(12, 2, 500), status: 'running' }
  const paused = { ...done(12, 2, 500), status: 'paused' }
  const result = summarizeStudyTime([done(11, 29, 80), running, paused], NOW)
  assert.deepEqual(result, { today: 0, week: 0, month: 0, bySubject: [] })
})

test('totals: a late-night session counts toward the day it started', () => {
  const result = summarizeStudyTime([done(12, 1, 7200, 'a', 23)], NOW)
  assert.equal(result.today, 0)
  assert.equal(result.week, 7200)
})

test('totals: per subject for this month, most studied first', () => {
  const sessions = [done(12, 1, 10, 'a'), done(12, 2, 50, 'b'), done(12, 2, 15, 'a')]
  assert.deepEqual(summarizeStudyTime(sessions, NOW).bySubject, [
    { subjectId: 'b', seconds: 50 },
    { subjectId: 'a', seconds: 25 },
  ])
})
