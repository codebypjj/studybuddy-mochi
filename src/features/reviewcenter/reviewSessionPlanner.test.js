import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getSessionsForDate } from './reviewSessionRules.js'

let counter = 0

function mk(overrides = {}) {
  counter += 1
  return {
    id: `s${counter}`,
    session_date: '2027-01-10',
    start_time: '09:00:00',
    end_time: '10:00:00',
    created_at: `2026-12-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}

const ids = (list) => list.map((session) => session.id)

test('getSessionsForDate returns only that day, earliest start first (mixed time formats)', () => {
  const late = mk({ start_time: '13:00:00' })
  const early = mk({ start_time: '08:30' })
  const otherDay = mk({ session_date: '2027-01-11' })
  assert.deepEqual(ids(getSessionsForDate([late, otherDay, early], '2027-01-10')), [
    early.id,
    late.id,
  ])
})

test('getSessionsForDate gives an empty list when nothing is on that day', () => {
  assert.deepEqual(getSessionsForDate([mk({ session_date: '2027-01-11' })], '2027-01-10'), [])
  assert.deepEqual(getSessionsForDate([], '2027-01-10'), [])
})

test('getSessionsForDate breaks ties by oldest entry and does not change its input', () => {
  const older = mk()
  const newer = mk()
  const input = [newer, older]
  assert.deepEqual(ids(getSessionsForDate(input, '2027-01-10')), [older.id, newer.id])
  assert.deepEqual(ids(input), [newer.id, older.id])
})
