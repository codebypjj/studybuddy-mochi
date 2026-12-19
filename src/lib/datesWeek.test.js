import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startOfWeek } from './dates.js'

test('startOfWeek returns the Monday of that week', () => {
  assert.equal(startOfWeek('2026-12-19'), '2026-12-14') // Saturday
  assert.equal(startOfWeek('2026-12-20'), '2026-12-14') // Sunday
  assert.equal(startOfWeek('2026-12-14'), '2026-12-14') // Monday itself
  assert.equal(startOfWeek('2026-12-21'), '2026-12-21') // next Monday starts a new week
})

test('startOfWeek works across year, leap-day and 1970 boundaries', () => {
  assert.equal(startOfWeek('2027-01-01'), '2026-12-28')
  assert.equal(startOfWeek('2028-02-29'), '2028-02-28')
  assert.equal(startOfWeek('1969-12-31'), '1969-12-29')
})

test('startOfWeek rejects invalid dates instead of guessing', () => {
  assert.throws(() => startOfWeek('2026-02-30'))
  assert.throws(() => startOfWeek('12/20/2026'))
})
