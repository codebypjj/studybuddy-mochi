import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getDashboardTasks, getMascotMessage, getTodaySessions } from './dashboardRules.js'

const TODAY = '2026-12-23'

function task(id, fields = {}) {
  return {
    id,
    status: 'todo',
    priority: 'medium',
    due_date: null,
    planned_date: null,
    planned_start: null,
    planned_end: null,
    completed_at: null,
    created_at: '2026-12-01T00:00:00Z',
    ...fields,
  }
}

const done = { status: 'completed', completed_at: '2026-12-23T01:00:00Z' }
const ids = (list) => list.map((item) => item.id)

test('dashboard: overdue tasks show once, under needs attention only', () => {
  const tasks = [task('late', { due_date: '2026-12-22', planned_date: TODAY })]
  const result = getDashboardTasks(tasks, TODAY)
  assert.deepEqual(ids(result.overdue), ['late'])
  assert.deepEqual(result.today, [])
})

test('dashboard: today holds planned, due and carried-over tasks', () => {
  const tasks = [
    task('planned', { planned_date: TODAY }),
    task('due', { due_date: TODAY }),
    task('carried', { planned_date: '2026-12-20' }),
    task('both', { planned_date: TODAY, due_date: TODAY }),
    task('tomorrow', { planned_date: '2026-12-24', due_date: '2026-12-24' }),
    task('unplanned'),
  ]
  const result = getDashboardTasks(tasks, TODAY)
  assert.deepEqual(ids(result.today).sort(), ['both', 'carried', 'due', 'planned'])
})

test('dashboard: finished tasks for today stay, but old finished ones do not', () => {
  const tasks = [
    task('done-today', { planned_date: TODAY, ...done }),
    task('done-old', { planned_date: '2026-12-20', due_date: '2026-12-21', ...done }),
    task('open', { planned_date: TODAY }),
  ]
  const result = getDashboardTasks(tasks, TODAY)
  assert.deepEqual(ids(result.today), ['open', 'done-today'])
  assert.deepEqual(result.overdue, [])
})

test("dashboard: another day's planned time does not jump the queue", () => {
  const at = (time) => ({ planned_start: `${time}:00`, planned_end: '23:00:00' })
  const tasks = [
    task('due-planned-later', { due_date: TODAY, planned_date: '2026-12-24', ...at('06:00') }),
    task('this-morning', { planned_date: TODAY, ...at('09:00') }),
  ]
  const result = getDashboardTasks(tasks, TODAY)
  assert.deepEqual(ids(result.today), ['this-morning', 'due-planned-later'])
  assert.equal(result.today[1].planned_start, '06:00:00') // the task itself is unchanged
})

test("dashboard: only today's review sessions, earliest first", () => {
  const session = (id, date, start) => ({
    id,
    session_date: date,
    start_time: start,
    created_at: '2026-12-01T00:00:00Z',
  })
  const sessions = [
    session('pm', TODAY, '13:00:00'),
    session('other', '2026-12-24', '08:00:00'),
    session('am', TODAY, '08:00:00'),
  ]
  assert.deepEqual(ids(getTodaySessions(sessions, TODAY)), ['am', 'pm'])
})

test("dashboard: Mochi's message fits the situation", () => {
  const open = task('a')
  const finished = task('b', done)
  assert.match(getMascotMessage({ overdue: [open], today: [] }), /slipped/)
  assert.match(getMascotMessage({ overdue: [], today: [] }), /Nothing is lined up/)
  assert.match(getMascotMessage({ overdue: [], today: [finished] }), /done/)
  assert.match(getMascotMessage({ overdue: [], today: [finished, open] }), /One task/)
})
