import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  isOpen,
  isOverdue,
  getDueState,
  describeDue,
  sortTasks,
  normalizeTaskInput,
  UPCOMING_DAYS,
  TITLE_MAX_LENGTH,
  NOTES_MAX_LENGTH,
} from './taskRules.js'

const TODAY = '2026-12-13'

let counter = 0
function makeTask(overrides = {}) {
  counter += 1
  return {
    id: `t${counter}`,
    title: `Task ${counter}`,
    status: 'todo',
    priority: 'medium',
    due_date: null,
    completed_at: null,
    created_at: `2026-12-01T00:00:${String(counter).padStart(2, '0')}Z`,
    ...overrides,
  }
}

test('overdue only applies to unfinished tasks with a past due date', () => {
  assert.equal(isOverdue(makeTask({ due_date: '2026-12-12' }), TODAY), true)
  assert.equal(isOverdue(makeTask({ due_date: '2026-12-13' }), TODAY), false)
  assert.equal(isOverdue(makeTask({ due_date: null }), TODAY), false)
  assert.equal(
    isOverdue(makeTask({ due_date: '2026-12-01', status: 'completed', completed_at: '2026-12-02T00:00:00Z' }), TODAY),
    false,
  )
  assert.equal(isOverdue(makeTask({ due_date: '2026-12-01', status: 'in_progress' }), TODAY), true)
})

test('getDueState classifies every case', () => {
  assert.deepEqual(getDueState(makeTask({ due_date: '2026-12-10' }), TODAY), { kind: 'overdue', days: 3 })
  assert.deepEqual(getDueState(makeTask({ due_date: '2026-12-13' }), TODAY), { kind: 'today', days: 0 })
  assert.deepEqual(getDueState(makeTask({ due_date: '2026-12-14' }), TODAY), { kind: 'tomorrow', days: 1 })
  assert.deepEqual(getDueState(makeTask({ due_date: '2026-12-20' }), TODAY), { kind: 'upcoming', days: 7 })
  assert.deepEqual(getDueState(makeTask({ due_date: '2026-12-21' }), TODAY), { kind: 'later', days: 8 })
  assert.deepEqual(getDueState(makeTask(), TODAY), { kind: 'none' })
  assert.deepEqual(
    getDueState(makeTask({ status: 'completed', due_date: '2026-12-01', completed_at: '2026-12-02T00:00:00Z' }), TODAY),
    { kind: 'done' },
  )
  assert.equal(UPCOMING_DAYS, 7)
})

test('describeDue gives readable badge text', () => {
  assert.equal(describeDue({ kind: 'overdue', days: 1 }, '2026-12-12', TODAY), 'Overdue by 1 day')
  assert.equal(describeDue({ kind: 'overdue', days: 3 }, '2026-12-10', TODAY), 'Overdue by 3 days')
  assert.equal(describeDue({ kind: 'today', days: 0 }, TODAY, TODAY), 'Due today')
  assert.equal(describeDue({ kind: 'tomorrow', days: 1 }, '2026-12-14', TODAY), 'Due tomorrow')
  assert.equal(describeDue({ kind: 'none' }, null, TODAY), null)
  assert.equal(describeDue({ kind: 'done' }, '2026-12-01', TODAY), null)
})

test('sort: same due date goes High -> Medium -> Low', () => {
  const low = makeTask({ title: 'low', priority: 'low', due_date: '2026-12-15' })
  const high = makeTask({ title: 'high', priority: 'high', due_date: '2026-12-15' })
  const medium = makeTask({ title: 'medium', priority: 'medium', due_date: '2026-12-15' })
  assert.deepEqual(sortTasks([low, high, medium]).map((t) => t.title), ['high', 'medium', 'low'])
})

test('sort: overdue first, then soonest due, then no-date tasks last', () => {
  const noDate = makeTask({ title: 'no date', priority: 'high' })
  const later = makeTask({ title: 'later', due_date: '2026-12-30' })
  const overdue = makeTask({ title: 'overdue', priority: 'low', due_date: '2026-12-01' })
  const soon = makeTask({ title: 'soon', due_date: '2026-12-14' })
  assert.deepEqual(sortTasks([noDate, later, overdue, soon]).map((t) => t.title), [
    'overdue',
    'soon',
    'later',
    'no date',
  ])
})

test('sort: due date outranks priority (a low overdue task beats a high future task)', () => {
  const highFuture = makeTask({ title: 'high future', priority: 'high', due_date: '2026-12-20' })
  const lowOverdue = makeTask({ title: 'low overdue', priority: 'low', due_date: '2026-12-01' })
  assert.deepEqual(sortTasks([highFuture, lowOverdue]).map((t) => t.title), ['low overdue', 'high future'])
})

test('sort: completed tasks go last, most recently completed first', () => {
  const doneOld = makeTask({ title: 'done old', status: 'completed', completed_at: '2026-12-02T10:00:00Z' })
  const doneNew = makeTask({ title: 'done new', status: 'completed', completed_at: '2026-12-10T10:00:00Z' })
  const open = makeTask({ title: 'open', due_date: '2027-06-01' })
  assert.deepEqual(sortTasks([doneOld, open, doneNew]).map((t) => t.title), ['open', 'done new', 'done old'])
})

test('sort: full tie falls back to oldest first, and the input array is not changed', () => {
  const first = makeTask({ title: 'first' })
  const second = makeTask({ title: 'second' })
  const input = [second, first]
  const sorted = sortTasks(input)
  assert.deepEqual(sorted.map((t) => t.title), ['first', 'second'])
  assert.deepEqual(input.map((t) => t.title), ['second', 'first'])
  assert.notEqual(sorted, input)
})

test('isOpen is true for todo and in_progress only', () => {
  assert.equal(isOpen(makeTask({ status: 'todo' })), true)
  assert.equal(isOpen(makeTask({ status: 'in_progress' })), true)
  assert.equal(isOpen(makeTask({ status: 'completed' })), false)
})

const goodForm = {
  title: '  Read chapter 1  ',
  notes: '',
  priority: 'high',
  dueDate: '',
  subjectId: '',
  topicId: '',
}

test('normalizeTaskInput trims, and turns empty strings into null', () => {
  const { value, error } = normalizeTaskInput(goodForm)
  assert.equal(error, undefined)
  assert.deepEqual(value, {
    title: 'Read chapter 1',
    notes: null,
    priority: 'high',
    due_date: null,
    subject_id: null,
    topic_id: null,
  })
})

test('normalizeTaskInput keeps real values', () => {
  const { value } = normalizeTaskInput({
    ...goodForm,
    notes: ' bring calculator ',
    dueDate: '2026-12-20',
    subjectId: 'subj-1',
    topicId: 'topic-1',
  })
  assert.equal(value.notes, 'bring calculator')
  assert.equal(value.due_date, '2026-12-20')
  assert.equal(value.subject_id, 'subj-1')
  assert.equal(value.topic_id, 'topic-1')
})

test('normalizeTaskInput drops a topic that has no subject', () => {
  const { value } = normalizeTaskInput({ ...goodForm, subjectId: '', topicId: 'topic-1' })
  assert.equal(value.subject_id, null)
  assert.equal(value.topic_id, null)
})

test('normalizeTaskInput rejects bad input with a friendly message', () => {
  assert.match(normalizeTaskInput({ ...goodForm, title: '   ' }).error, /title/i)
  assert.match(normalizeTaskInput({ ...goodForm, title: 'x'.repeat(TITLE_MAX_LENGTH + 1) }).error, /too long/i)
  assert.match(normalizeTaskInput({ ...goodForm, notes: 'x'.repeat(NOTES_MAX_LENGTH + 1) }).error, /too long/i)
  assert.match(normalizeTaskInput({ ...goodForm, priority: 'urgent' }).error, /priority/i)
  assert.match(normalizeTaskInput({ ...goodForm, dueDate: '2026-02-30' }).error, /due date/i)
  assert.equal(normalizeTaskInput({ ...goodForm, title: 'x'.repeat(TITLE_MAX_LENGTH) }).error, undefined)
})
