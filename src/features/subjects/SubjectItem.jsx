import { useState } from 'react'
import { Pencil, Archive, ArchiveRestore, Check, X } from 'lucide-react'

export default function SubjectItem({ subject, onRename, onSetArchived }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(subject.name)
  const [errorMessage, setErrorMessage] = useState('')
  const [busy, setBusy] = useState(false)

  function startEditing() {
    setDraft(subject.name)
    setErrorMessage('')
    setEditing(true)
  }

  function cancelEditing() {
    setErrorMessage('')
    setEditing(false)
  }

  async function handleSave(event) {
    event.preventDefault()
    const trimmed = draft.trim()

    if (!trimmed) {
      setErrorMessage('The name cannot be empty.')
      return
    }
    if (trimmed === subject.name) {
      setEditing(false)
      return
    }

    setBusy(true)
    try {
      await onRename(subject.id, trimmed)
      setEditing(false)
    } catch (err) {
      console.error('Could not rename subject:', err)
      setErrorMessage(
        err.code === '23505'
          ? 'You already have a subject with that name (it may be archived).'
          : 'Could not save the new name. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleArchiveToggle() {
    setErrorMessage('')
    setBusy(true)
    try {
      await onSetArchived(subject.id, !subject.is_archived)
    } catch (err) {
      console.error('Could not update subject:', err)
      setErrorMessage('Could not update the subject. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (editing) {
    return (
      <li className="subject-row">
        <form className="rename-form" onSubmit={handleSave}>
          <label className="field rename-field">
            <span className="visually-hidden">Subject name</span>
            <input
              type="text"
              value={draft}
              maxLength={100}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <button type="submit" className="icon-btn" disabled={busy} aria-label="Save name">
            <Check size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            onClick={cancelEditing}
            aria-label="Cancel renaming"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </form>
        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}
      </li>
    )
  }

  return (
    <li className="subject-row">
      <div className="subject-row-main">
        <span className={subject.is_archived ? 'subject-name archived' : 'subject-name'}>
          {subject.name}
        </span>
        <div className="row-actions">
          {!subject.is_archived && (
            <button
              type="button"
              className="icon-btn"
              onClick={startEditing}
              disabled={busy}
              aria-label={`Rename ${subject.name}`}
            >
              <Pencil size={20} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={handleArchiveToggle}
            disabled={busy}
            aria-label={
              subject.is_archived ? `Restore ${subject.name}` : `Archive ${subject.name}`
            }
          >
            {subject.is_archived ? (
              <ArchiveRestore size={20} aria-hidden="true" />
            ) : (
              <Archive size={20} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}
    </li>
  )
}
