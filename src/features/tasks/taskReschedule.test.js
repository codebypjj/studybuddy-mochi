import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  canReschedule,
  getQuickReschedules,
  validateRescheduleDate,
} from './taskReschedule.js'

const TODAY = '2026-12-19'

test('only unfinished tasks can be rescheduled', () => {
  assert.equal(canReschedule({ status: 'todo' }), true)
  assert.equal(canReschedule({ status: 'in_progress' }), true)
  assert.equal(canReschedule({ status: 'completed' }), false)
})

test('quick reschedules give today and tomorrow', () => {
  const [a, b] = getQuickReschedules(TODAY)
  assert.deepEqual(a, { key: 'today', label: 'Today', date: '2026-12-19' })
  assert.deepEqual(b, { key: 'tomorrow', label: 'Tomorrow', date: '2026-12-20' })
})

test('tomorrow is correct across month, year and leap-day boundaries', () => {
  assert.equal(getQuickReschedules('2026-12-31')[1].date, '2027-01-01')
  assert.equal(getQuickReschedules('2026-02-28')[1].date, '2026-03-01')
  assert.equal(getQuickReschedules('2028-02-28')[1].date, '2028-02-29')
  assert.equal(getQuickReschedules('2028-02-29')[1].date, '2028-03-01')
})

test('today and later dates are accepted', () => {
  assert.deepEqual(validateRescheduleDate('2026-12-19', TODAY), { value: '2026-12-19' })
  assert.deepEqual(validateRescheduleDate('2027-01-05', TODAY), { value: '2027-01-05' })
})

test('past dates are rejected', () => {
  const expected = { error: 'Pick today or a later date.' }
  assert.deepEqual(validateRescheduleDate('2026-12-18', TODAY), expected)
  assert.deepEqual(validateRescheduleDate('2025-01-01', TODAY), expected)
})

test('empty dates are rejected', () => {
  assert.deepEqual(validateRescheduleDate('', TODAY), { error: 'Please pick a date.' })
  assert.deepEqual(validateRescheduleDate(null, TODAY), { error: 'Please pick a date.' })
})

test('invalid dates are rejected', () => {
  const expected = { error: 'Please enter a valid date.' }
  assert.deepEqual(validateRescheduleDate('2026-02-30', TODAY), expected)
  assert.deepEqual(validateRescheduleDate('12/20/2026', TODAY), expected)
  assert.deepEqual(validateRescheduleDate('20261-01-01', TODAY), expected)
})
