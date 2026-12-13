import { test } from 'node:test'
import assert from 'node:assert/strict'
import process from 'node:process'
import { todayLocal, daysBetween, addDays, isValidDateString, formatDateShort } from './dates.js'

test('todayLocal uses the local calendar date, including just after midnight and just before', () => {
  assert.equal(todayLocal(new Date(2026, 11, 13, 0, 30)), '2026-12-13')
  assert.equal(todayLocal(new Date(2026, 11, 13, 23, 59)), '2026-12-13')
})

test('todayLocal pads single-digit months and days', () => {
  assert.equal(todayLocal(new Date(2027, 0, 5, 12, 0)), '2027-01-05')
})

test('todayLocal matches the device calendar for an instant near the UTC day boundary', () => {
  // 2026-12-12 22:00 UTC. In Manila (UTC+8) it is already 6:00 AM on Dec 13.
  const instant = new Date('2026-12-12T22:00:00Z')
  const expected = instant.toLocaleDateString('en-CA') // independent way to get the local YYYY-MM-DD
  assert.equal(todayLocal(instant), expected)
})

test(
  'REGRESSION: in Manila, the UTC shortcut is a day behind but todayLocal is right',
  { skip: process.env.TZ !== 'Asia/Manila' },
  () => {
    const instant = new Date('2026-12-12T22:00:00Z')
    assert.equal(instant.toISOString().slice(0, 10), '2026-12-12') // the naive approach: WRONG
    assert.equal(todayLocal(instant), '2026-12-13') // ours: right
  },
)

test('daysBetween counts whole calendar days, across month, year and leap day', () => {
  assert.equal(daysBetween('2026-12-13', '2026-12-13'), 0)
  assert.equal(daysBetween('2026-12-13', '2026-12-14'), 1)
  assert.equal(daysBetween('2026-12-13', '2026-12-10'), -3)
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1)
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2) // 2028 is a leap year
  assert.equal(daysBetween('2027-02-28', '2027-03-01'), 1)
})

test('daysBetween is not affected by daylight saving changes', () => {
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2)
  assert.equal(daysBetween('2026-10-30', '2026-11-02'), 3)
})

test('addDays moves forward and backward across boundaries', () => {
  assert.equal(addDays('2026-12-13', 1), '2026-12-14')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2027-01-01', -1), '2026-12-31')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addDays('2026-12-13', 0), '2026-12-13')
})

test('invalid dates are rejected instead of silently rolling over', () => {
  for (const bad of ['2026-02-30', '2026-13-01', '2026-00-10', '12/13/2026', '2026-1-5', '', null, undefined]) {
    assert.equal(isValidDateString(bad), false, `expected ${String(bad)} to be invalid`)
  }
  assert.equal(isValidDateString('2028-02-29'), true)
  assert.equal(isValidDateString('2027-02-29'), false)
  assert.throws(() => daysBetween('2026-02-30', '2026-03-01'))
})

test('formatDateShort never shifts the day, and adds the year only when it differs', () => {
  assert.equal(formatDateShort('2026-12-13', '2026-12-01', 'en-US'), 'Sun, Dec 13')
  assert.equal(formatDateShort('2027-01-05', '2026-12-01', 'en-US'), 'Tue, Jan 5, 2027')
})
