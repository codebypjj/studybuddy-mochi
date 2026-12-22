import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import ManualSessionForm from './ManualSessionForm.jsx'
import { createManualSession, deleteStudySession } from './studySessions.api.js'
import { STUDY_SESSION_NOT_FOUND_CODE, formatDuration } from './timerRules.js'
import './history.css'

const PAGE_SIZE = 20

const formatDay = (value) => new Date(value).toLocaleDateString([], { dateStyle: 'medium' })
const formatTime = (value) => new Date(value).toLocaleTimeString([], { timeStyle: 'short' })

export default function StudyHistory({ sessions, subjects, topics, onAdd, onRemove, onReload }) {
  const [showForm, setShowForm] = useState(false)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [deleting, setDeleting] = useState(null) // the session waiting for confirmation
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [notice, setNotice] = useState('')

  // Newest first. Sorted here because a manual entry can be older than saved ones.
  const finished = sessions
    .filter((session) => session.status === 'completed')
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))
  const activeSubjects = subjects.filter((subject) => !subject.is_archived)

  function describe(session) {
    const subject = subjects.find((s) => s.id === session.subject_id)?.name ?? 'Study session'
    const topic = topics.find((t) => t.id === session.topic_id)?.name
    return topic ? `${subject}: ${topic}` : subject
  }

  async function handleCreate(row) {
    setNotice('')
    const created = await createManualSession(row)
    onAdd(created)
    setShowForm(false)
    setNotice(`Added ${formatDuration(created.accumulated_seconds)} to your history.`)
  }

  async function handleDelete() {
    setBusy(true)
    setErrorMessage('')
    setNotice('')
    try {
      await deleteStudySession(deleting.id)
      onRemove(deleting.id)
      setDeleting(null)
    } catch (err) {
      console.error('Could not delete the study session:', err)
      if (err.code === STUDY_SESSION_NOT_FOUND_CODE) {
        setDeleting(null)
        onReload()
        setNotice('That session was already deleted, so the list was refreshed.')
      } else {
        setErrorMessage('Could not delete the session. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="history" aria-labelledby="history-heading">
      <div className="history-header">
        <h2 id="history-heading">History</h2>
        {activeSubjects.length > 0 && (
          <Button variant="soft" onClick={() => setShowForm((open) => !open)}>
            <span className="btn-content">
              <Plus size={20} aria-hidden="true" />
              {showForm ? 'Close' : 'Add past session'}
            </span>
          </Button>
        )}
      </div>

      {showForm && (
        <ManualSessionForm
          subjects={activeSubjects}
          topics={topics}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}

      {finished.length === 0 ? (
        <p className="muted">No finished sessions yet.</p>
      ) : (
        <ul className="history-list">
          {finished.slice(0, shown).map((session) => (
            <li key={session.id} className="history-row">
              <div className="history-main">
                <p className="history-title">{describe(session)}</p>
                <p className="muted">
                  {formatDay(session.started_at)}, {formatTime(session.started_at)} to{' '}
                  {formatTime(session.ended_at)}
                  {session.source === 'manual' && ' (added by hand)'}
                </p>
                {session.notes && <p className="history-notes">{session.notes}</p>}
              </div>
              <span className="history-duration">
                {formatDuration(session.accumulated_seconds)}
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Delete ${describe(session)}, ${formatDay(session.started_at)}`}
                onClick={() => {
                  setErrorMessage('')
                  setDeleting(session)
                }}
              >
                <Trash2 size={20} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {finished.length > shown && (
        <Button variant="soft" onClick={() => setShown((count) => count + PAGE_SIZE)}>
          Show more
        </Button>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this session?"
          message={`${describe(deleting)}, ${formatDuration(deleting.accumulated_seconds)}. This cannot be undone.`}
          busyLabel="Deleting..."
          busy={busy}
          errorMessage={errorMessage}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  )
}
