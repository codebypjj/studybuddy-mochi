import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import {
  SESSION_LOCATION_MAX_LENGTH,
  SESSION_NOTES_MAX_LENGTH,
  SESSION_NOT_FOUND_CODE,
  SESSION_TITLE_MAX_LENGTH,
  normalizeSessionInput,
  sessionToFormValues,
} from './reviewSessionRules.js'

const EMPTY_FORM = {
  title: '',
  subjectId: '',
  topicId: '',
  date: '',
  start: '',
  end: '',
  location: '',
  notes: '',
}

// Used for both adding a session (no initialSession) and editing one.
// onSubmit receives database-ready fields. Errors it throws are shown here.
export default function SessionForm({
  subjects,
  topics,
  initialSession = null,
  submitLabel = 'Add session',
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() =>
    initialSession ? sessionToFormValues(initialSession) : EMPTY_FORM,
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // Archived subjects and topics are hidden from the pickers, except the ones this
  // session already uses, so editing an old session never silently drops its link.
  const subjectOptions = subjects.filter(
    (subject) => !subject.is_archived || subject.id === initialSession?.subject_id,
  )
  const topicOptions = topics.filter(
    (topic) =>
      topic.subject_id === form.subjectId &&
      (!topic.is_archived || topic.id === initialSession?.topic_id),
  )

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function handleSubjectChange(subjectId) {
    // A topic belongs to one subject, so changing the subject clears the topic.
    setForm((current) => ({ ...current, subjectId, topicId: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setErrorMessage('')

    const { value, error } = normalizeSessionInput(form)
    if (error) {
      setErrorMessage(error)
      return
    }

    setSaving(true)
    try {
      await onSubmit(value)
      if (!initialSession) setForm(EMPTY_FORM)
    } catch (err) {
      console.error('Could not save review session:', err)
      if (err.code === SESSION_NOT_FOUND_CODE) {
        setErrorMessage('This session no longer exists.')
      } else if (err.code === '23503') {
        // 23503 = foreign key violation: the subject or topic is gone or does not match.
        setErrorMessage(
          'That subject or topic is no longer available. Please refresh the page and try again.',
        )
      } else {
        setErrorMessage('Could not save the session. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label className="field span-2">
        Title
        <input
          type="text"
          value={form.title}
          maxLength={SESSION_TITLE_MAX_LENGTH}
          placeholder="e.g. Financial Accounting lecture"
          onChange={(e) => updateField('title', e.target.value)}
        />
      </label>

      <label className="field">
        Subject (optional)
        <select value={form.subjectId} onChange={(e) => handleSubjectChange(e.target.value)}>
          <option value="">No subject</option>
          {subjectOptions.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
              {subject.is_archived ? ' (archived)' : ''}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Topic (optional)
        <select
          value={form.topicId}
          disabled={!form.subjectId}
          onChange={(e) => updateField('topicId', e.target.value)}
        >
          <option value="">{form.subjectId ? 'No topic' : 'Choose a subject first'}</option>
          {topicOptions.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
              {topic.is_archived ? ' (archived)' : ''}
            </option>
          ))}
        </select>
      </label>

      <label className="field span-2">
        Date
        <input
          type="date"
          value={form.date}
          onChange={(e) => updateField('date', e.target.value)}
        />
      </label>

      <label className="field">
        Start time
        <input
          type="time"
          value={form.start}
          onChange={(e) => updateField('start', e.target.value)}
        />
      </label>

      <label className="field">
        End time
        <input
          type="time"
          value={form.end}
          onChange={(e) => updateField('end', e.target.value)}
        />
      </label>

      <label className="field span-2">
        Location (optional)
        <input
          type="text"
          value={form.location}
          maxLength={SESSION_LOCATION_MAX_LENGTH}
          placeholder="e.g. Room 204 or Zoom"
          onChange={(e) => updateField('location', e.target.value)}
        />
      </label>

      <label className="field span-2">
        Notes (optional)
        <textarea
          value={form.notes}
          maxLength={SESSION_NOTES_MAX_LENGTH}
          rows={3}
          onChange={(e) => updateField('notes', e.target.value)}
        />
      </label>

      {errorMessage && (
        <p className="form-error span-2" role="alert">
          {errorMessage}
        </p>
      )}

      <div className="form-actions span-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
        <Button variant="soft" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
