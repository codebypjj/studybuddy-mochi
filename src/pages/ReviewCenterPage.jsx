import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import SessionForm from '../features/reviewcenter/SessionForm.jsx'
import SessionItem from '../features/reviewcenter/SessionItem.jsx'
import {
  SESSION_NOT_FOUND_CODE,
  splitSessions,
} from '../features/reviewcenter/reviewSessionRules.js'
import {
  createSession,
  deleteSession,
  updateSession,
} from '../features/reviewcenter/reviewSessions.api.js'
import { useReviewSessions } from '../features/reviewcenter/useReviewSessions.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import { todayLocal } from '../lib/dates.js'
import '../features/tasks/tasks.css'
import '../features/reviewcenter/reviewcenter.css'

export default function ReviewCenterPage() {
  const { sessions, loading, error, reload, addSession, replaceSession, removeSession } =
    useReviewSessions()
  const { subjects, error: subjectsError } = useSubjects()
  const { topics, error: topicsError } = useTopics()
  const [showForm, setShowForm] = useState(false)
  const [showPast, setShowPast] = useState(false)
  const [notice, setNotice] = useState('')

  const today = todayLocal()
  const { upcoming, past } = useMemo(() => splitSessions(sessions, today), [sessions, today])

  const subjectNames = useMemo(
    () => Object.fromEntries(subjects.map((subject) => [subject.id, subject.name])),
    [subjects],
  )
  const topicNames = useMemo(
    () => Object.fromEntries(topics.map((topic) => [topic.id, topic.name])),
    [topics],
  )

  // If the session no longer exists (for example deleted on another device), refresh
  // the list and say so. The error is passed on so the row can show its own message.
  async function runSessionAction(action) {
    setNotice('')
    try {
      return await action()
    } catch (err) {
      if (err.code === SESSION_NOT_FOUND_CODE) {
        reload()
        setNotice('That session no longer exists, so the list was refreshed.')
      }
      throw err
    }
  }

  async function handleCreate(fields) {
    setNotice('')
    const created = await createSession(fields)
    addSession(created)
    setShowForm(false)
  }

  async function handleUpdate(id, fields) {
    const saved = await runSessionAction(() => updateSession(id, fields))
    replaceSession(saved)
  }

  async function handleDelete(id) {
    await runSessionAction(() => deleteSession(id))
    removeSession(id)
  }

  function renderRow(session) {
    return (
      <SessionItem
        key={session.id}
        session={session}
        subjects={subjects}
        topics={topics}
        today={today}
        subjectName={subjectNames[session.subject_id]}
        topicName={topicNames[session.topic_id]}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    )
  }

  const showContent = !loading && !error

  return (
    <div>
      <div className="page-header">
        <h1>Review Center Schedule</h1>
        <Button onClick={() => setShowForm((open) => !open)}>
          <span className="btn-content">
            <Plus size={20} aria-hidden="true" />
            {showForm ? 'Close' : 'New session'}
          </span>
        </Button>
      </div>

      {showForm && (
        <SessionForm
          subjects={subjects}
          topics={topics}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      {(subjectsError || topicsError) && (
        <p className="form-error" role="alert">
          Could not load your subjects and topics, so subject names may be missing.
        </p>
      )}

      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}

      {loading && <p className="muted">Loading your sessions...</p>}

      {!loading && error && (
        <div role="alert">
          <p className="form-error">Could not load your sessions.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {showContent && sessions.length === 0 && (
        <div className="empty-state">
          <Mascot size={72} title="" />
          <p className="muted">
            No sessions yet. Tap &ldquo;New session&rdquo; to add one from your review
            center&rsquo;s schedule.
          </p>
        </div>
      )}

      {showContent && sessions.length > 0 && (
        <>
          <section className="session-section" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading">Upcoming ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p className="muted">No upcoming sessions.</p>
            ) : (
              <ul className="task-list session-list">{upcoming.map(renderRow)}</ul>
            )}
          </section>

          {past.length > 0 && (
            <section className="session-section" aria-labelledby="past-heading">
              <h2 id="past-heading">Past ({past.length})</h2>
              <button
                type="button"
                className="text-btn"
                aria-expanded={showPast}
                onClick={() => setShowPast((open) => !open)}
              >
                {showPast ? 'Hide past sessions' : 'Show past sessions'}
              </button>
              {showPast && <ul className="task-list session-list">{past.map(renderRow)}</ul>}
            </section>
          )}
        </>
      )}
    </div>
  )
}
