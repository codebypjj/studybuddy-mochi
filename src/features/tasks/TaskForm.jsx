import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import {
  normalizeTaskInput,
  PRIORITY_LABELS,
  TITLE_MAX_LENGTH,
  NOTES_MAX_LENGTH,
} from './taskRules.js'

const EMPTY_FORM = {
  title: '',
  subjectId: '',
  topicId: '',
  priority: 'medium',
  dueDate: '',
  notes: '',
}

export default function TaskForm({ subjects, topics, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // Archived subjects and topics are hidden from the pickers.
  const subjectOptions = subjects.filter((subject) => !subject.is_archived)
  const topicOptions = topics.filter(
    (topic) => topic.subject_id === form.subjectId && !topic.is_archived,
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
    setErrorMessage('')

    const { value, error } = normalizeTaskInput(form)
    if (error) {
      setErrorMessage(error)
      return
    }

    setSaving(true)
    try {
      await onSubmit(value)
      setForm(EMPTY_FORM)
    } catch (err) {
      console.error('Could not create task:', err)
      // 23503 = foreign key violation: the subject or topic no longer exists for her.
      setErrorMessage(
        err.code === '23503'
          ? 'That subject or topic is no longer available. Please refresh the page and try again.'
          : 'Could not save the task. Please try again.',
      )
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
          maxLength={TITLE_MAX_LENGTH}
          placeholder="e.g. Finish audit evidence reviewer"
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
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Priority
        <select value={form.priority} onChange={(e) => updateField('priority', e.target.value)}>
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Due date (optional)
        <input
          type="date"
          value={form.dueDate}
          onChange={(e) => updateField('dueDate', e.target.value)}
        />
      </label>

      <label className="field span-2">
        Notes (optional)
        <textarea
          value={form.notes}
          maxLength={NOTES_MAX_LENGTH}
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
          {saving ? 'Saving...' : 'Add task'}
        </Button>
        <Button variant="soft" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
