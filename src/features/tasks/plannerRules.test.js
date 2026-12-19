import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPlanChange,
  getCarriedOver,
  getNeedsPlan,
  getPlanWarning,
  getTasksForDate,
  getWeekDays,
  getWeekPlan,
  isPlanUnchanged,
  normalizeTime,
  planToFormValues,
  sortPlanned,
  validatePlanInput,
} from './plannerRules.js'

const TODAY = '2026-12-19'
let counter = 0

function mk(overrides = {}) {
  counter += 1
  return {
    id: `t${counter}`,
    status: 'todo',
    priority: 'medium',
    due_date: null,
    planned_date: null,
    planned_start: null,
    planned_end: null,
    created_at: `2026-12-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}

const ids = (list) => list.map((task) => task.id)

test('normalizeTime turns database times into HH:MM and rejects bad ones', () => {
  assert.equal(normalizeTime('09:00:00'), '09:00')
  assert.equal(normalizeTime('09:00'), '09:00')
  assert.equal(normalizeTime('23:59:59'), '23:59')
  assert.equal(normalizeTime(null), null)
  assert.equal(normalizeTime(''), null)
  assert.equal(normalizeTime('24:00:00'), null)
  assert.equal(normalizeTime('12:60'), null)
  assert.equal(normalizeTime('9:00'), null)
})

test('sortPlanned: timed tasks by start time, then untimed (mixed time formats)', () => {
  const a = mk({ planned_start: '13:00:00', planned_end: '14:00:00' })
  const b = mk()
  const c = mk({ planned_start: '09:00', planned_end: '10:00' })
  assert.deepEqual(ids(sortPlanned([a, b, c])), [c.id, a.id, b.id])
})

test('sortPlanned: finished tasks go after open ones, even with an earlier time', () => {
  const open = mk()
  const done = mk({ status: 'completed', planned_start: '08:00', planned_end: '09:00' })
  assert.deepEqual(ids(sortPlanned([done, open])), [open.id, done.id])
})

test('sortPlanned: same slot goes High, Medium, Low', () => {
  const low = mk({ priority: 'low' })
  const high = mk({ priority: 'high' })
  const medium = mk({ priority: 'medium' })
  assert.deepEqual(ids(sortPlanned([low, high, medium])), [high.id, medium.id, low.id])
})

test('sortPlanned: full tie falls back to oldest first and does not change its input', () => {
  const older = mk()
  const newer = mk()
  const input = [newer, older]
  assert.deepEqual(ids(sortPlanned(input)), [older.id, newer.id])
  assert.deepEqual(ids(input), [newer.id, older.id])
})

test('getTasksForDate returns only that day, including finished tasks', () => {
  const open = mk({ planned_date: '2026-12-20' })
  const done = mk({ planned_date: '2026-12-20', status: 'completed' })
  const other = mk({ planned_date: '2026-12-21' })
  const unplanned = mk()
  const result = getTasksForDate([other, done, unplanned, open], '2026-12-20')
  assert.deepEqual(ids(result), [open.id, done.id])
})

test('getCarriedOver: unfinished tasks planned before today, oldest day first', () => {
  const a = mk({ planned_date: '2026-12-18' })
  const b = mk({ planned_date: '2026-12-10' })
  const todayTask = mk({ planned_date: TODAY })
  const doneOld = mk({ planned_date: '2026-12-01', status: 'completed' })
  const unplanned = mk()
  const inProgress = mk({ planned_date: '2026-12-15', status: 'in_progress' })
  const result = getCarriedOver([a, b, todayTask, doneOld, unplanned, inProgress], TODAY)
  assert.deepEqual(ids(result), [b.id, inProgress.id, a.id])
})

test('getNeedsPlan: unfinished tasks with no planned date, soonest deadline first', () => {
  const later = mk({ due_date: '2026-12-25' })
  const noDue = mk()
  const sooner = mk({ due_date: '2026-12-20', status: 'in_progress' })
  const planned = mk({ planned_date: '2026-12-22' })
  const done = mk({ status: 'completed' })
  const result = getNeedsPlan([later, noDue, planned, done, sooner])
  assert.deepEqual(ids(result), [sooner.id, later.id, noDue.id])
})

test('getWeekDays gives seven days from Monday, across a year boundary', () => {
  assert.deepEqual(getWeekDays('2026-12-28'), [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ])
})

test('getWeekPlan puts each task on its own day and leaves other weeks out', () => {
  const mon = mk({ planned_date: '2026-12-14' })
  const sun = mk({ planned_date: '2026-12-20' })
  const nextWeek = mk({ planned_date: '2026-12-21' })
  const unplanned = mk()
  const week = getWeekPlan([mon, sun, nextWeek, unplanned], '2026-12-14')
  assert.equal(week.length, 7)
  assert.equal(week[0].date, '2026-12-14')
  assert.deepEqual(ids(week[0].tasks), [mon.id])
  assert.equal(week[6].date, '2026-12-20')
  assert.deepEqual(ids(week[6].tasks), [sun.id])
  assert.ok(week.slice(1, 6).every((day) => day.tasks.length === 0))
})

test('buildPlanChange always returns exactly the three planned_ columns', () => {
  const change = buildPlanChange('2026-12-20', '09:00', '10:30')
  assert.deepEqual(Object.keys(change).sort(), ['planned_date', 'planned_end', 'planned_start'])
  assert.deepEqual(change, {
    planned_date: '2026-12-20',
    planned_start: '09:00',
    planned_end: '10:30',
  })
})

test('buildPlanChange: the database rules hold for EVERY input', () => {
  const dates = [null, '', '2026-12-20']
  const times = [null, '', '09:00', '10:00']
  for (const date of dates) {
    for (const start of times) {
      for (const end of times) {
        const change = buildPlanChange(date, start, end)
        if (change.planned_date === null) {
          assert.equal(change.planned_start, null)
          assert.equal(change.planned_end, null)
        }
        assert.equal(change.planned_start === null, change.planned_end === null)
      }
    }
  }
})

test('validatePlanInput: empty date with empty times clears the plan', () => {
  assert.deepEqual(validatePlanInput({ date: '', start: '', end: '' }), {
    value: { planned_date: null, planned_start: null, planned_end: null },
  })
})

test('validatePlanInput: a date alone is fine and has no times', () => {
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: '', end: '' }), {
    value: { planned_date: '2026-12-20', planned_start: null, planned_end: null },
  })
})

test('validatePlanInput: a full plan is accepted, and seconds are dropped', () => {
  assert.deepEqual(
    validatePlanInput({ date: '2026-12-20', start: '09:00:00', end: '10:30:00' }),
    { value: { planned_date: '2026-12-20', planned_start: '09:00', planned_end: '10:30' } },
  )
})

test('validatePlanInput: past dates are allowed when planning', () => {
  assert.deepEqual(validatePlanInput({ date: '2026-12-01', start: '', end: '' }).value, {
    planned_date: '2026-12-01',
    planned_start: null,
    planned_end: null,
  })
})

test('validatePlanInput rejects bad input with a friendly message', () => {
  assert.deepEqual(validatePlanInput({ date: '', start: '09:00', end: '10:00' }), {
    error: 'Pick a date before adding times.',
  })
  assert.deepEqual(validatePlanInput({ date: '2026-02-30', start: '', end: '' }), {
    error: 'Please enter a valid date.',
  })
  const pairError = { error: 'Enter both a start and an end time, or leave both empty.' }
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: '09:00', end: '' }), pairError)
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: '', end: '10:00' }), pairError)
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: 'abc', end: '10:00' }), {
    error: 'Please enter valid times.',
  })
  const orderError = { error: 'The end time must be after the start time.' }
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: '10:00', end: '10:00' }), orderError)
  assert.deepEqual(validatePlanInput({ date: '2026-12-20', start: '10:00', end: '09:00' }), orderError)
})

test('round trip: opening the plan form and saving untouched changes nothing', () => {
  const task = mk({
    planned_date: '2026-12-20',
    planned_start: '09:00:00',
    planned_end: '10:30:00',
  })
  const form = planToFormValues(task)
  assert.deepEqual(form, { date: '2026-12-20', start: '09:00', end: '10:30' })
  const { value } = validatePlanInput(form)
  assert.equal(isPlanUnchanged(task, value), true)

  const changed = validatePlanInput({ ...form, end: '11:00' }).value
  assert.equal(isPlanUnchanged(task, changed), false)
})

test('isPlanUnchanged handles tasks with no plan, and a date with no times', () => {
  const empty = mk()
  assert.equal(isPlanUnchanged(empty, buildPlanChange(null, null, null)), true)
  assert.equal(isPlanUnchanged(empty, buildPlanChange('2026-12-20', null, null)), false)

  const dateOnly = mk({ planned_date: '2026-12-20' })
  assert.equal(isPlanUnchanged(dateOnly, buildPlanChange('2026-12-20', null, null)), true)
})

test('getPlanWarning only warns when the plan is after the due date', () => {
  const task = mk({ due_date: '2026-12-22' })
  assert.equal(getPlanWarning(task, '2026-12-23'), 'This is after the due date.')
  assert.equal(getPlanWarning(task, '2026-12-22'), null)
  assert.equal(getPlanWarning(task, '2026-12-20'), null)
  assert.equal(getPlanWarning(mk(), '2026-12-23'), null)
  assert.equal(getPlanWarning(task, ''), null)
})
