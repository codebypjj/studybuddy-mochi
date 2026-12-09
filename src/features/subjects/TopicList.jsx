import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'

export default function TopicList({ subjectName, topics, onAdd }) {
  const [name, setName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const activeTopics = topics.filter((topic) => !topic.is_archived)

  async function handleSubmit(event) {
    event.preventDefault()
    setErrorMessage('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setErrorMessage('Please enter a topic name.')
      return
    }

    setSaving(true)
    try {
      await onAdd(trimmedName)
      setName('')
    } catch (err) {
      console.error('Could not create topic:', err)
      setErrorMessage(
        err.code === '23505'
          ? 'This subject already has a topic with that name (it may be archived).'
          : 'Could not save the topic. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="topic-section">
      {activeTopics.length === 0 ? (
        <p className="muted topic-empty">No topics yet.</p>
      ) : (
        <ul className="topic-list">
          {activeTopics.map((topic) => (
            <li key={topic.id} className="topic-row">
              {topic.name}
            </li>
          ))}
        </ul>
      )}

      <form className="topic-form" onSubmit={handleSubmit}>
        <label className="field topic-field">
          <span className="visually-hidden">New topic in {subjectName}</span>
          <input
            type="text"
            value={name}
            maxLength={100}
            placeholder="Add a topic"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <Button type="submit" variant="soft" disabled={saving}>
          {saving ? 'Adding...' : 'Add'}
        </Button>
      </form>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
