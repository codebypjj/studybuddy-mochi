import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import PlannerSessionRow from '../features/planner/PlannerSessionRow.jsx'
import PlannerTaskRow from '../features/planner/PlannerTaskRow.jsx'
import WeekView from '../features/planner/WeekView.jsx'
import { getSessionsForDate } from '../features/reviewcenter/reviewSessionRules.js'
import { useReviewSessions } from '../features/reviewcenter/useReviewSessions.js'
import { getCarriedOver, getNeedsPlan, getTasksForDate } from '../features/tasks/plannerRules.js'
import { setTaskPlan, setTaskStatus } from '../features/tasks/tasks.api.js'
import { TASK_NOT_FOUND_CODE } from '../features/tasks/taskRules.js'
import { useTasks } from '../features/tasks/useTasks.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import { addDays, formatDateShort, startOfWeek, todayLocal } from '../lib/dates.js'
import '../features/tasks/tasks.css'
import '../features/planner/planner.css'

export default function PlannerPage() {
  const { tasks, loading, error, reload, replaceTask } = useTasks()
  const { sessions, error: sessionsError } = useReviewSessions()
  const { subjects, error: subjectsError } = useSubjects()
  const { topics, error: topicsError } = useTopics()
  const today = todayLocal()
  const [view, setView] = useState('day')
  const [selectedDate, setSelectedDate] = useState(today)
  const [notice, setNotice] = useState('')

  const isToday = selectedDate === today
  const weekStart = startOfWeek(selectedDate)
  const isCurrentWeek = weekStart === startOfWeek(today)

  const dayTasks = useMemo(() => getTasksForDate(tasks, selectedDate), [tasks, selectedDate])
  const daySessions = useMemo(
    () => getSessionsForDate(sessions, selectedDate),
    [sessions, selectedDate],
  )
  const carriedOver = useMemo(() => getCarriedOver(tasks, today), [tasks, today])
  const needsPlan = useMemo(() => getNeedsPlan(tasks), [tasks])

  const subjectNames = useMemo(
    () => Object.fromEntries(subjects.map((subject) => [subject.id, subject.name])),
    [subjects],
  )
  const topicNames = useMemo(
    () => Object.fromEntries(topics.map((topic) => [topic.id, topic.name])),
    [topics],
  )

  // If the task no longer exists (for example deleted on another device), refresh
  // the list and say so. The error is passed on so the row can show its own message.
  async function runTaskAction(action) {
    setNotice('')
    try {
      return await action()
    } catch (err) {
      if (err.code === TASK_NOT_FOUND_CODE) {
        reload()
        setNotice('That task no longer exists, so the list was refreshed.')
      }
      throw err
    }
  }

  async function handlePlan(id, change) {
    const saved = await runTaskAction(() => setTaskPlan(id, change))
    replaceTask(saved)
  }

  async function handleSetStatus(id, status) {
    const saved = await runTaskAction(() => setTaskStatus(id, status))
    replaceTask(saved)
  }

  function openDay(date) {
    setSelectedDate(date)
    setView('day')
  }

  function renderRow(task, variant) {
    return (
      <PlannerTaskRow
        key={task.id}
        task={task}
        variant={variant}
        today={today}
        selectedDate={selectedDate}
        subjectName={subjectNames[task.subject_id]}
        topicName={topicNames[task.topic_id]}
        onSetStatus={handleSetStatus}
        onPlan={handlePlan}
      />
    )
  }

  const showContent = !loading && !error
  const hasAnything = tasks.length > 0 || sessions.length > 0

  return (
    <div>
      <div className="page-header">
        <h1>Planner</h1>
      </div>

      {(subjectsError || topicsError) && (
        <p className="form-error" role="alert">
          Could not load your subjects and topics, so subject names may be missing.
        </p>
      )}

      {sessionsError && (
        <p className="form-error" role="alert">
          Could not load your review center sessions, so they are not shown here.
        </p>
      )}

      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}

      {loading && <p className="muted">Loading your planner...</p>}

      {!loading && error && (
        <div role="alert">
          <p className="form-error">Could not load your tasks.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {showContent && !hasAnything && (
        <div className="empty-state">
          <Mascot size={72} title="" />
          <p className="muted">No tasks yet. Add some in My Tasks, then plan them here.</p>
        </div>
      )}

      {showContent && hasAnything && (
        <>
          <div className="view-toggle">
            <button
              type="button"
              className="summary-chip"
              aria-pressed={view === 'day'}
              onClick={() => setView('day')}
            >
              Day
            </button>
            <button
              type="button"
              className="summary-chip"
              aria-pressed={view === 'week'}
              onClick={() => setView('week')}
            >
              Week
            </button>
          </div>

          {view === 'day' && (
            <>
              <div className="planner-nav">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Previous day"
                  onClick={() => setSelectedDate(addDays(selectedDate, -1))}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <h2 className="planner-date">
                  {formatDateShort(selectedDate, today)}
                  {isToday && <span className="muted"> (today)</span>}
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Next day"
                  onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
                <Button variant="soft" disabled={isToday} onClick={() => setSelectedDate(today)}>
                  Today
                </Button>
              </div>

              {isToday && carriedOver.length > 0 && (
                <section className="planner-section" aria-labelledby="carried-heading">
                  <h2 id="carried-heading">Carried over ({carriedOver.length})</h2>
                  <ul className="task-list">
                    {carriedOver.map((task) => renderRow(task, 'carried'))}
                  </ul>
                </section>
              )}

              {daySessions.length > 0 && (
                <section className="planner-section" aria-labelledby="sessions-heading">
                  <h2 id="sessions-heading">Review center ({daySessions.length})</h2>
                  <ul className="task-list">
                    {daySessions.map((session) => (
                      <PlannerSessionRow
                        key={session.id}
                        session={session}
                        subjectName={subjectNames[session.subject_id]}
                        topicName={topicNames[session.topic_id]}
                      />
                    ))}
                  </ul>
                  <p className="muted">Edit these on the Review Center Schedule page.</p>
                </section>
              )}

              <section className="planner-section" aria-labelledby="day-heading">
                <h2 id="day-heading">{isToday ? 'Planned for today' : 'Planned for this day'}</h2>
                {dayTasks.length === 0 ? (
                  <p className="muted">Nothing planned for this day yet.</p>
                ) : (
                  <ul className="task-list">{dayTasks.map((task) => renderRow(task, 'day'))}</ul>
                )}
              </section>

              {needsPlan.length > 0 && (
                <section className="planner-section" aria-labelledby="needs-heading">
                  <h2 id="needs-heading">Needs a plan ({needsPlan.length})</h2>
                  <ul className="task-list">{needsPlan.map((task) => renderRow(task, 'needs'))}</ul>
                </section>
              )}
            </>
          )}

          {view === 'week' && (
            <>
              <div className="planner-nav">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Previous week"
                  onClick={() => setSelectedDate(addDays(selectedDate, -7))}
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <h2 className="planner-date">
                  {formatDateShort(weekStart, today)} &ndash;{' '}
                  {formatDateShort(addDays(weekStart, 6), today)}
                </h2>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Next week"
                  onClick={() => setSelectedDate(addDays(selectedDate, 7))}
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
                <Button variant="soft" disabled={isCurrentWeek} onClick={() => setSelectedDate(today)}>
                  Today
                </Button>
              </div>

              {carriedOver.length > 0 && (
                <p className="muted" role="status">
                  {carriedOver.length} unfinished {carriedOver.length === 1 ? 'task was' : 'tasks were'}{' '}
                  planned for earlier days.{' '}
                  <button type="button" className="text-btn" onClick={() => openDay(today)}>
                    Go to today
                  </button>
                </p>
              )}

              <WeekView
                tasks={tasks}
                sessions={sessions}
                weekStart={weekStart}
                today={today}
                onSelectDay={openDay}
              />

              {needsPlan.length > 0 && (
                <p className="muted">
                  {needsPlan.length} {needsPlan.length === 1 ? 'task needs' : 'tasks need'} a plan.
                  Open a day to plan them.
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
