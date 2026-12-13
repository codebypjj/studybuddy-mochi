import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  buildStatusChange,
  pickEditableFields,
  taskToFormValues,
  isTaskUnchanged,
  normalizeTaskInput,
  STATUS_LABELS,
  TASK_NOT_FOUND_CODE,
} from './taskRules.js'

const NOW = new Date('2026-12-13T06:30:00.000Z')

test('buildStatusChange: completing sets status AND completed_at together', () => {
  assert.deepEqual(buildStatusChange('completed', NOW), {
    status: 'completed',
    completed_at: '2026-12-13T06:30:00.000Z',
  })
})

test('buildStatusChange: un-completing and starting clear completed_at', () => {
  assert.deepEqual(buildStatusChange('todo', NOW), { status: 'todo', completed_at: null })
  assert.deepEqual(buildStatusChange('in_progress', NOW), { status: 'in_progress', completed_at: null })
})

test('buildStatusChange: the database rule holds for EVERY status', () => {
  for (const status of Object.keys(STATUS_LABELS)) {
    const change = buildStatusChange(status, NOW)
    assert.equal(change.status === 'completed', change.completed_at !== null, `rule broken for ${status}`)
    assert.deepEqual(Object.keys(change).sort(), ['completed_at', 'status'])
  }
})

test('buildStatusChange: rejects an unknown status instead of sending it', () => {
  assert.throws(() => buildStatusChange('done'), /Unknown task status/)
  assert.throws(() => buildStatusChange(undefined), /Unknown task status/)
  assert.throws(() => buildStatusChange('toString'), /Unknown task status/)
})

test('buildStatusChange: uses the current time when none is given', () => {
  const before = Date.now()
  const { completed_at } = buildStatusChange('completed')
  const stamp = Date.parse(completed_at)
  assert.ok(stamp >= before && stamp <= Date.now())
})

test('pickEditableFields keeps only the six editable columns', () => {
  const picked = pickEditableFields({
    title: 'x',
    notes: null,
    priority: 'low',
    due_date: null,
    subject_id: null,
    topic_id: null,
    status: 'completed',
    completed_at: '2026-12-13T00:00:00Z',
    planned_date: '2026-12-14',
    planned_start: '09:00',
    planned_end: '10:00',
    user_id: 'someone-else',
    id: 'other',
  })
  assert.deepEqual(Object.keys(picked).sort(), ['due_date', 'notes', 'priority', 'subject_id', 'title', 'topic_id'])
})

test('pickEditableFields keeps explicit nulls (clearing a field is a real change)', () => {
  assert.deepEqual(pickEditableFields({ notes: null, due_date: null }), { notes: null, due_date: null })
})

const savedTask = {
  id: 'abc',
  title: 'Finish reviewer',
  notes: null,
  priority: 'high',
  due_date: '2026-12-20',
  subject_id: 'subj-1',
  topic_id: null,
  status: 'in_progress',
  completed_at: null,
}

test('taskToFormValues turns nulls into empty strings and keeps real values', () => {
  assert.deepEqual(taskToFormValues(savedTask), {
    title: 'Finish reviewer',
    subjectId: 'subj-1',
    topicId: '',
    priority: 'high',
    dueDate: '2026-12-20',
    notes: '',
  })
})

test('round trip: opening the edit form and saving untouched changes nothing', () => {
  const { value } = normalizeTaskInput(taskToFormValues(savedTask))
  assert.equal(isTaskUnchanged(savedTask, value), true)

  const full = { ...savedTask, notes: 'bring calculator', topic_id: 'topic-1', due_date: null }
  assert.equal(isTaskUnchanged(full, normalizeTaskInput(taskToFormValues(full)).value), true)
})

test('isTaskUnchanged notices a change in each editable field', () => {
  const form = taskToFormValues(savedTask)
  const changed = (patch) => isTaskUnchanged(savedTask, normalizeTaskInput({ ...form, ...patch }).value)

  assert.equal(changed({ title: 'Other title' }), false)
  assert.equal(changed({ notes: 'new note' }), false)
  assert.equal(changed({ priority: 'low' }), false)
  assert.equal(changed({ dueDate: '' }), false)
  assert.equal(changed({ dueDate: '2026-12-21' }), false)
  assert.equal(changed({ subjectId: '' }), false)
  assert.equal(changed({ topicId: 'topic-9' }), false)
  assert.equal(changed({}), true)
})

test('isTaskUnchanged treats trimmed-identical text as unchanged', () => {
  const form = { ...taskToFormValues(savedTask), title: '  Finish reviewer  ' }
  assert.equal(isTaskUnchanged(savedTask, normalizeTaskInput(form).value), true)
})

test('the not-found code is a stable string the UI can compare against', () => {
  assert.equal(TASK_NOT_FOUND_CODE, 'TASK_NOT_FOUND')
})
