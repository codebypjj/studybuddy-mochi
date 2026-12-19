import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPlanChange, pickPlanFields } from './plannerRules.js'

test('pickPlanFields keeps only the three planned_ columns', () => {
  const sneaky = {
    planned_date: '2026-12-20',
    planned_start: '09:00',
    planned_end: '10:00',
    status: 'completed',
    completed_at: '2026-12-19T00:00:00Z',
    due_date: '2027-01-01',
    title: 'changed',
    user_id: 'someone-else',
  }
  assert.deepEqual(pickPlanFields(sneaky), {
    planned_date: '2026-12-20',
    planned_start: '09:00',
    planned_end: '10:00',
  })
})

test('pickPlanFields keeps explicit nulls (clearing a plan is a real change)', () => {
  assert.deepEqual(pickPlanFields(buildPlanChange(null, null, null)), {
    planned_date: null,
    planned_start: null,
    planned_end: null,
  })
})

test('a plan payload built by buildPlanChange passes through unchanged', () => {
  const change = buildPlanChange('2026-12-20', '09:00', '10:30')
  assert.deepEqual(pickPlanFields(change), change)
})
