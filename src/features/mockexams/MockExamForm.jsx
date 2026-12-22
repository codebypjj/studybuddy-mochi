import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { todayLocal } from '../../lib/dates.js'
import { MOCK_NOTES_MAX_LENGTH, normalizeMockExamInput } from './mockExamRules.js'

// `subjects` are the active ones only. `onSubmit` handles its own save errors and
// returns a message to show, or nothing when the form is finished with.
export default function MockExamForm({ subjects, topics, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => ({
    subjectId: '',
    topicId: '',
    date: todayLocal(),
    score: '',
    total: '',
    notes: '',
  }))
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

    const { value, error } = normalizeMockExamInput(form, todayLocal())
    if (error) {
      setErrorMessage(error)
      return
    }

    setSaving(true)
    const message = await onSubmit(value)
    if (message) {
      setErrorMessage(message)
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
          <option value="">{form.subjectId ? 'Whole subject' : 'Choose a subject first'}</option>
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
        Score
        <input
          type="text"
          inputMode="decimal"
          value={form.score}
          onChange={(e) => updateField('score', e.target.value)}
        />
      </label>

      <label className="field">
        Total
        <input
          type="text"
          inputMode="decimal"
          value={form.total}
          onChange={(e) => updateField('total', e.target.value)}
        />
      </label>

      <label className="field span-2">
        Notes (optional)
        <textarea
          rows={3}
          maxLength={MOCK_NOTES_MAX_LENGTH}
          value={form.notes}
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
          {saving ? 'Saving...' : 'Save exam'}
        </Button>
        <Button variant="soft" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
