import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import SessionForm from './SessionForm.jsx'
import { formatDateShort } from '../../lib/dates.js'
import {
  SESSION_NOT_FOUND_CODE,
  formatTimeRange,
  isSessionUnchanged,
} from './reviewSessionRules.js'

const MISSING_SESSION_MESSAGE = 'This session no longer exists. The list has been refreshed.'

export default function SessionItem({
  session,
  subjects,
  topics,
  subjectName,
  topicName,
  today,
  onUpdate,
  onDelete,
}) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function handleSave(fields) {
    // Nothing changed? Skip the request. Errors are thrown on purpose: SessionForm shows them.
    if (!isSessionUnchanged(session, fields)) {
      await onUpdate(session.id, fields)
    }
    setEditing(false)
  }

  function openDeleteDialog() {
    setDeleteError('')
    setConfirmingDelete(true)
  }

  async function handleConfirmDelete() {
    if (busy) return
    setDeleteError('')
    setBusy(true)
    try {
      await onDelete(session.id)
      // On success the row disappears from the list, which also closes the dialog.
    } catch (err) {
      console.error('Could not delete review session:', err)
      setDeleteError(
        err.code === SESSION_NOT_FOUND_CODE
          ? MISSING_SESSION_MESSAGE
          : 'Could not delete the session. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="session-row">
        <SessionForm
          subjects={subjects}
          topics={topics}
          initialSession={session}
          submitLabel="Save changes"
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  return (
    <li className="session-row">
      <div className="session-row-main">
        <div>
          <p className="session-when">
            {formatDateShort(session.session_date, today)} &middot; {formatTimeRange(session)}
          </p>
          <p className="session-title">{session.title}</p>
          <div className="task-meta">
            {subjectName && (
              <span>
                {subjectName}
                {topicName ? ` \u203A ${topicName}` : ''}
              </span>
            )}
            {session.location && <span>{session.location}</span>}
          </div>
          {session.notes && <p className="task-notes">{session.notes}</p>}
        </div>

        <div className="session-actions">
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label={`Edit "${session.title}"`}
            onClick={() => setEditing(true)}
          >
            <Pencil size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label={`Delete "${session.title}"`}
            onClick={openDeleteDialog}
          >
            <Trash2 size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {confirmingDelete && (
        <ConfirmDialog
          title="Delete this session?"
          message={`"${session.title}" will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete"
          busyLabel="Deleting..."
          busy={busy}
          errorMessage={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </li>
  )
}
