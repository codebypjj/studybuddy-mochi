import { isOpen, isOverdue, sortTasks } from '../tasks/taskRules.js'
import { sortPlanned } from '../tasks/plannerRules.js'
import { sortSessions } from '../reviewcenter/reviewSessionRules.js'

// What the Dashboard shows. `today` is "YYYY-MM-DD". Each task appears at most once:
// overdue ones under "needs attention", everything else for today under "today".

export function isCarriedOver(task, today) {
  return isOpen(task) && Boolean(task.planned_date) && task.planned_date < today
}

export function getDashboardTasks(tasks, today) {
  const overdue = sortTasks(tasks.filter((task) => isOverdue(task, today)))

  const forToday = tasks.filter(
    (task) =>
      !isOverdue(task, today) &&
      (task.planned_date === today || task.due_date === today || isCarriedOver(task, today)),
  )

  // A planned time only orders the list when the plan is for today.
  const byId = new Map(forToday.map((task) => [task.id, task]))
  const todayList = sortPlanned(
    forToday.map((task) =>
      task.planned_date === today ? task : { ...task, planned_start: null, planned_end: null },
    ),
  ).map((task) => byId.get(task.id))

  return { overdue, today: todayList }
}

export function getTodaySessions(sessions, today) {
  return sortSessions(sessions.filter((session) => session.session_date === today))
}

// One short message from Mochi. It talks about the situation, never about her worth.
export function getMascotMessage({ overdue, today }) {
  if (overdue.length > 0) {
    return 'Some tasks slipped past their date. Pick one, or give it a new day.'
  }
  if (today.length === 0) return 'Nothing is lined up for today. Plan a task, or take a breather.'
  if (today.every((task) => !isOpen(task))) return "Today's tasks are done. Nicely handled."
  return 'One task at a time. Start with the first on your list.'
}
