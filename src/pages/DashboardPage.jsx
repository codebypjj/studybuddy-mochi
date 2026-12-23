import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import DashboardTaskRow from '../features/dashboard/DashboardTaskRow.jsx'
import {
  getDashboardTasks,
  getMascotMessage,
  getTodaySessions,
} from '../features/dashboard/dashboardRules.js'
import PlannerSessionRow from '../features/planner/PlannerSessionRow.jsx'
import { useReviewSessions } from '../features/reviewcenter/useReviewSessions.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import { setTaskStatus } from '../features/tasks/tasks.api.js'
import { TASK_NOT_FOUND_CODE } from '../features/tasks/taskRules.js'
import { useTasks } from '../features/tasks/useTasks.js'
import { findUnfinished, formatDuration } from '../features/tracker/timerRules.js'
import { summarizeStudyTime } from '../features/tracker/totalsRules.js'
import { useNow } from '../features/tracker/useNow.js'
import { useStudySessions } from '../features/tracker/useStudySessions.js'
import { formatDateShort, todayLocal } from '../lib/dates.js'
import '../features/tasks/tasks.css'
import '../features/planner/planner.css'
import '../features/dashboard/dashboard.css'

const duration = (seconds) => (seconds === 0 ? '0m' : formatDuration(seconds))

function LoadError({ what, onRetry }) {
  return (
    <div role="alert">
      <p className="form-error">Could not load {what}.</p>
      <Button variant="soft" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

export default function DashboardPage() {
  const tasksData = useTasks()
  const reviews = useReviewSessions()
  const study = useStudySessions()
  const { subjects, loading: subjectsLoading, error: subjectsError } = useSubjects()
  const { topics, error: topicsError } = useTopics()
  const nowMs = useNow(false) // refreshes when she comes back to the tab
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const today = todayLocal(new Date(nowMs))
  const { overdue, today: todayTasks } = getDashboardTasks(tasksData.tasks, today)
  const todaySessions = getTodaySessions(reviews.sessions, today)
  const totals = summarizeStudyTime(study.sessions, nowMs)
  const timer = findUnfinished(study.sessions)
  const tasksReady = !tasksData.loading && !tasksData.error

  const subjectName = (id) => subjects.find((subject) => subject.id === id)?.name
  const topicName = (id) => topics.find((topic) => topic.id === id)?.name

  async function handleToggle(task, completed) {
    setBusyId(task.id)
    setNotice('')
    setErrorMessage('')
    try {
      tasksData.replaceTask(await setTaskStatus(task.id, completed ? 'completed' : 'todo'))
      if (completed) setNotice(`Completed "${task.title}".`)
    } catch (err) {
      console.error('Could not update the task:', err)
      if (err.code === TASK_NOT_FOUND_CODE) {
        tasksData.reload()
        setNotice('That task no longer exists, so the list was refreshed.')
      } else {
        setErrorMessage('Could not update the task. Please try again.')
      }
    } finally {
      setBusyId(null)
    }
  }

  const renderTask = (task) => (
    <DashboardTaskRow
      key={task.id}
      task={task}
      subjectName={subjectName(task.subject_id)}
      today={today}
      busy={busyId !== null}
      onToggle={handleToggle}
    />
  )

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">{formatDateShort(today, today)}</p>

      {tasksReady && (
        <div className="mascot-greeting">
          <Mascot size={72} />
          <p className="muted">{getMascotMessage({ overdue, today: todayTasks })}</p>
        </div>
      )}

      {!subjectsLoading && !subjectsError && subjects.length === 0 && (
        <p>
          New here? <Link to="/subjects">Start by adding your subjects.</Link>
        </p>
      )}

      {(subjectsError || topicsError) && (
        <p className="form-error" role="alert">
          Could not load your subjects and topics, so some names may be missing.
        </p>
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      {tasksData.loading && <p className="muted">Loading your tasks...</p>}
      {!tasksData.loading && tasksData.error && (
        <LoadError what="your tasks" onRetry={tasksData.reload} />
      )}

      {tasksReady && overdue.length > 0 && (
        <section className="dashboard-section" aria-labelledby="attention-heading">
          <h2 id="attention-heading">Needs attention ({overdue.length})</h2>
          <ul className="task-list">{overdue.map(renderTask)}</ul>
          <Link to="/tasks">Reschedule in My Tasks</Link>
        </section>
      )}

      {tasksReady && (
        <section className="dashboard-section" aria-labelledby="today-heading">
          <h2 id="today-heading">Today</h2>
          {todayTasks.length === 0 ? (
            <p className="muted">No tasks for today.</p>
          ) : (
            <ul className="task-list">{todayTasks.map(renderTask)}</ul>
          )}
          <Link to="/planner">Open the Planner</Link>
        </section>
      )}

      {reviews.error && <LoadError what="your review sessions" onRetry={reviews.reload} />}
      {!reviews.error && todaySessions.length > 0 && (
        <section className="dashboard-section" aria-labelledby="review-heading">
          <h2 id="review-heading">Review center</h2>
          <ul className="task-list">
            {todaySessions.map((session) => (
              <PlannerSessionRow
                key={session.id}
                session={session}
                subjectName={subjectName(session.subject_id)}
                topicName={topicName(session.topic_id)}
              />
            ))}
          </ul>
        </section>
      )}

      <section className="dashboard-section" aria-labelledby="study-heading">
        <h2 id="study-heading">Study time</h2>
        {study.loading && <p className="muted">Loading your study time...</p>}
        {!study.loading && study.error && (
          <LoadError what="your study time" onRetry={study.reload} />
        )}
        {!study.loading && !study.error && (
          <>
            <p>
              Today <strong>{duration(totals.today)}</strong>, this week{' '}
              <strong>{duration(totals.week)}</strong>
            </p>
            {timer && <p className="muted">A timer is {timer.status}.</p>}
            <Link to="/tracker">{timer ? 'Go to your timer' : 'Start studying'}</Link>
          </>
        )}
      </section>
    </div>
  )
}
