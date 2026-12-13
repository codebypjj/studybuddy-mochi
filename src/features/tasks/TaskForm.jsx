import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import {
  normalizeTaskInput,
  taskToFormValues,
  PRIORITY_LABELS,
  TASK_NOT_FOUND_CODE,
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

// Used for both creating a task (no initialTask) and editing one (initialTask given).
export default function TaskForm({
  subjects,
  topics,
  initialTask = null,
  submitLabel = 'Add task',
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(() =>
    initialTask ? taskToFormValues(initialTask) : EMPTY_FORM,
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  // Archived subjects and topics are hidden from the pickers, except the ones this
  // task already uses, so editing an old task never silently drops its link.
  const subjectOptions = subjects.filter(
    (subject) => !subject.is_archived || subject.id === initialTask?.subject_id,
  )
  const topicOptions = topics.filter(
    (topic) =>
      topic.subject_id === form.subjectId &&
      (!topic.is_archived || topic.id === initialTask?.topic_id),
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

    const { value, error } = normalizeTaskInput(form)
    if (error) {
      setErrorMessage(error)
      return
    }

    setSaving(true)
    try {
      await onSubmit(value)
      if (!initialTask) setForm(EMPTY_FORM)
    } catch (err) {
      console.error('Could not save task:', err)
      if (err.code === TASK_NOT_FOUND_CODE) {
        setErrorMessage('This task no longer exists.')
      } else if (err.code === '23503') {
        // 23503 = foreign key violation: the subject or topic is gone or does not match.
        setErrorMessage(
          'That subject or topic is no longer available. Please refresh the page and try again.',
        )
      } else {
        setErrorMessage('Could not save the task. Please try again.')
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
          {saving ? 'Saving...' : submitLabel}
        </Button>
        <Button variant="soft" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
