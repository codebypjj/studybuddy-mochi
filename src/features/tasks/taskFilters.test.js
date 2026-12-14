import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_FILTERS,
  SUMMARY_TO_DUE_FILTER,
  filterTasks,
  taskMatchesFilters,
  summarizeTasks,
  countActiveFilters,
  filtersAreDefault,
} from './taskFilters.js'
import { addDays } from '../../lib/dates.js'

const TODAY = '2026-12-13'
const day = (offset) => addDays(TODAY, offset)

let counter = 0
function makeTask(overrides = {}) {
  counter += 1
  return {
    id: `t${counter}`,
    title: `Task ${counter}`,
    status: 'todo',
    priority: 'medium',
    due_date: null,
    subject_id: null,
    topic_id: null,
    completed_at: null,
    created_at: `2026-12-01T00:00:${String(counter % 60).padStart(2, '0')}Z`,
    ...overrides,
  }
}
const done = (overrides = {}) =>
  makeTask({ status: 'completed', completed_at: '2026-12-10T00:00:00Z', ...overrides })
const ids = (tasks) => tasks.map((t) => t.id)
const only = (patch) => ({ ...DEFAULT_FILTERS, ...patch })

test('default filters hide ONLY completed tasks: overdue and undated tasks stay visible', () => {
  const overdue = makeTask({ due_date: day(-5), priority: 'low' })
  const inProgress = makeTask({ status: 'in_progress', due_date: day(-1) })
  const undated = makeTask()
  const finished = done({ due_date: day(-9) })
  const shown = filterTasks([overdue, inProgress, undated, finished], DEFAULT_FILTERS, TODAY)
  assert.deepEqual(ids(shown), ids([overdue, inProgress, undated]))
})

test('status filter', () => {
  const todo = makeTask()
  const doing = makeTask({ status: 'in_progress' })
  const finished = done()
  const all = [todo, doing, finished]
  assert.deepEqual(ids(filterTasks(all, only({ status: 'all' }), TODAY)), ids(all))
  assert.deepEqual(ids(filterTasks(all, only({ status: 'todo' }), TODAY)), ids([todo]))
  assert.deepEqual(ids(filterTasks(all, only({ status: 'in_progress' }), TODAY)), ids([doing]))
  assert.deepEqual(ids(filterTasks(all, only({ status: 'completed' }), TODAY)), ids([finished]))
})

test('an unrecognised filter value never hides tasks', () => {
  const all = [makeTask(), makeTask({ status: 'in_progress' }), done()]
  const weird = { status: 'bogus', priority: 'urgent', subject: 'all', due: 'someday' }
  assert.deepEqual(ids(filterTasks(all, weird, TODAY)), ids(all))
})

test('priority filter', () => {
  const high = makeTask({ priority: 'high' })
  const medium = makeTask({ priority: 'medium' })
  const low = makeTask({ priority: 'low' })
  const all = [high, medium, low]
  assert.deepEqual(ids(filterTasks(all, only({ priority: 'high' }), TODAY)), ids([high]))
  assert.deepEqual(ids(filterTasks(all, only({ priority: 'low' }), TODAY)), ids([low]))
  assert.deepEqual(ids(filterTasks(all, only({ priority: 'all' }), TODAY)), ids(all))
})

test('subject filter: all, none, and a specific subject', () => {
  const a = makeTask({ subject_id: 's1' })
  const b = makeTask({ subject_id: 's2' })
  const loose = makeTask()
  const all = [a, b, loose]
  assert.deepEqual(ids(filterTasks(all, only({ subject: 'all' }), TODAY)), ids(all))
  assert.deepEqual(ids(filterTasks(all, only({ subject: 'none' }), TODAY)), ids([loose]))
  assert.deepEqual(ids(filterTasks(all, only({ subject: 's1' }), TODAY)), ids([a]))
  assert.deepEqual(ids(filterTasks(all, only({ subject: 'missing' }), TODAY)), [])
})

test('due filter: overdue is strictly before today and only for unfinished tasks', () => {
  const yesterday = makeTask({ due_date: day(-1) })
  const longAgo = makeTask({ due_date: day(-30), status: 'in_progress' })
  const todayTask = makeTask({ due_date: day(0) })
  const finishedLate = done({ due_date: day(-3) })
  const undated = makeTask()
  const all = [yesterday, longAgo, todayTask, finishedLate, undated]
  const shown = filterTasks(all, only({ status: 'all', due: 'overdue' }), TODAY)
  assert.deepEqual(ids(shown), ids([yesterday, longAgo]))
})

test('due filter: today', () => {
  const t0 = makeTask({ due_date: day(0) })
  const tm = makeTask({ due_date: day(1) })
  const ty = makeTask({ due_date: day(-1) })
  assert.deepEqual(ids(filterTasks([t0, tm, ty], only({ due: 'today' }), TODAY)), ids([t0]))
})

test('due filter: upcoming is tomorrow through day 7 (today is NOT included, day 8 is out)', () => {
  const edges = [-1, 0, 1, 7, 8].map((offset) => makeTask({ due_date: day(offset) }))
  const shown = filterTasks(edges, only({ due: 'week' }), TODAY)
  assert.deepEqual(shown.map((t) => t.due_date), [day(1), day(7)])
})

test('due filter: no due date', () => {
  const dated = makeTask({ due_date: day(2) })
  const undated = makeTask()
  const undatedDone = done()
  const shown = filterTasks([dated, undated, undatedDone], only({ status: 'all', due: 'none' }), TODAY)
  assert.deepEqual(ids(shown), ids([undated, undatedDone]))
})

test('with Status set to All, date filters also show what was finished that day', () => {
  const finishedToday = done({ due_date: day(0) })
  const openToday = makeTask({ due_date: day(0) })
  assert.deepEqual(ids(filterTasks([finishedToday, openToday], only({ due: 'today' }), TODAY)), ids([openToday]))
  assert.deepEqual(
    ids(filterTasks([finishedToday, openToday], only({ status: 'all', due: 'today' }), TODAY)),
    ids([finishedToday, openToday]),
  )
})

test('filters combine with AND', () => {
  const match = makeTask({ priority: 'high', subject_id: 's1', due_date: day(-2) })
  const wrongPriority = makeTask({ priority: 'low', subject_id: 's1', due_date: day(-2) })
  const wrongSubject = makeTask({ priority: 'high', subject_id: 's2', due_date: day(-2) })
  const notOverdue = makeTask({ priority: 'high', subject_id: 's1', due_date: day(3) })
  const filters = { status: 'open', priority: 'high', subject: 's1', due: 'overdue' }
  assert.deepEqual(ids(filterTasks([match, wrongPriority, wrongSubject, notOverdue], filters, TODAY)), ids([match]))
})

test('filterTasks keeps the original order and does not change its input', () => {
  const input = [makeTask({ priority: 'low' }), makeTask({ priority: 'high' }), makeTask({ priority: 'low' })]
  const before = ids(input)
  const shown = filterTasks(input, only({ priority: 'low' }), TODAY)
  assert.deepEqual(ids(shown), [before[0], before[2]])
  assert.deepEqual(ids(input), before)
  assert.notEqual(shown, input)
})

test('summarizeTasks counts unfinished tasks only, and ignores undated ones', () => {
  const tasks = [
    makeTask({ due_date: day(-4) }),
    makeTask({ due_date: day(-1), status: 'in_progress' }),
    makeTask({ due_date: day(0) }),
    makeTask({ due_date: day(1) }),
    makeTask({ due_date: day(7) }),
    makeTask({ due_date: day(8) }),
    makeTask(),
    done({ due_date: day(-4) }),
    done({ due_date: day(0) }),
    done({ due_date: day(3) }),
  ]
  assert.deepEqual(summarizeTasks(tasks, TODAY), { overdue: 2, dueToday: 1, upcoming: 2 })
  assert.deepEqual(summarizeTasks([], TODAY), { overdue: 0, dueToday: 0, upcoming: 0 })
})

test('INVARIANT: every chip count equals the number of tasks shown after clicking that chip', () => {
  // The chips promise "N tasks". Clicking one must show exactly N. Checked on 300 random task sets.
  let seed = 12345
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  const pick = (list) => list[Math.floor(random() * list.length)]

  for (let round = 0; round < 300; round += 1) {
    const tasks = Array.from({ length: Math.floor(random() * 25) }, () => {
      const finished = random() < 0.3
      return makeTask({
        status: finished ? 'completed' : pick(['todo', 'in_progress']),
        completed_at: finished ? '2026-12-02T00:00:00Z' : null,
        priority: pick(['low', 'medium', 'high']),
        subject_id: pick([null, 's1', 's2']),
        due_date: random() < 0.2 ? null : day(Math.floor(random() * 30) - 12),
      })
    })
    const summary = summarizeTasks(tasks, TODAY)
    for (const [chip, dueFilter] of Object.entries(SUMMARY_TO_DUE_FILTER)) {
      const shown = filterTasks(tasks, { ...DEFAULT_FILTERS, due: dueFilter }, TODAY)
      assert.equal(shown.length, summary[chip], `round ${round}: chip "${chip}" disagrees with the list`)
    }
  }
})

test('INVARIANT: the default view always contains every overdue task', () => {
  const tasks = [
    makeTask({ due_date: day(-20), priority: 'low', subject_id: 's9' }),
    makeTask({ due_date: day(-1), status: 'in_progress' }),
    done({ due_date: day(-8) }),
    makeTask({ due_date: day(2) }),
  ]
  const shown = filterTasks(tasks, DEFAULT_FILTERS, TODAY)
  const overdueIds = summarizeTasks(tasks, TODAY).overdue
  assert.equal(shown.filter((t) => t.due_date < TODAY).length, overdueIds)
})

test('taskMatchesFilters agrees with filterTasks', () => {
  const t = makeTask({ priority: 'high' })
  assert.equal(taskMatchesFilters(t, only({ priority: 'high' }), TODAY), true)
  assert.equal(taskMatchesFilters(t, only({ priority: 'low' }), TODAY), false)
})

test('countActiveFilters and filtersAreDefault compare against the DEFAULT, not "all"', () => {
  assert.equal(countActiveFilters(DEFAULT_FILTERS), 0)
  assert.equal(filtersAreDefault(DEFAULT_FILTERS), true)
  assert.equal(countActiveFilters(only({ status: 'all' })), 1)
  assert.equal(countActiveFilters({ status: 'completed', priority: 'high', subject: 'none', due: 'today' }), 4)
  assert.equal(filtersAreDefault(only({ priority: 'low' })), false)
})

test('DEFAULT_FILTERS cannot be modified by accident', () => {
  assert.throws(() => {
    'use strict'
    DEFAULT_FILTERS.status = 'all'
  }, TypeError)
})
