import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { todayLocal } from '../../lib/dates.js'
import { STUDY_NOTES_MAX_LENGTH, normalizeManualInput } from './timerRules.js'

const EMPTY_FORM = { subjectId: '', topicId: '', date: '', start: '', end: '', notes: '' }

// Read only when the form is saved, never while rendering.
const currentTime = () => Date.now()

// `subjects` are the active ones only.
export default function ManualSessionForm({ subjects, topics, onSubmit, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const topicOptions = topics.filter(
    (topic) => topic.subject_id === form.subjectId && !topic.is_archived,
  )

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    setErrorMessage('')

    const { value, error } = normalizeManualInput(form, currentTime())
    if (error) {
      setErrorMessage(error)
      return
    }

    setSaving(true)
    try {
      await onSubmit(value)
    } catch (err) {
      console.error('Could not save the study session:', err)
      setErrorMessage('Could not save the session. Please try again.')
      setSaving(false)
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label className="field">
        Subject
        <select
          value={form.subjectId}
          onChange={(e) =>
            setForm((current) => ({ ...current, subjectId: e.target.value, topicId: '' }))
          }
        >
          <option value="">Choose a subject</option>
          {subjects.map((subject) => (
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

      <label className="field span-2">
        Date
        <input
          type="date"
          value={form.date}
          max={todayLocal()}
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
        <input type="time" value={form.end} onChange={(e) => updateField('end', e.target.value)} />
      </label>

      <label className="field span-2">
        Notes (optional)
        <textarea
          value={form.notes}
          maxLength={STUDY_NOTES_MAX_LENGTH}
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
          {saving ? 'Saving...' : 'Save session'}
        </Button>
        <Button variant="soft" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
