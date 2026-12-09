import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import TopicRow from './TopicRow.jsx'

export default function TopicList({
  subjectName,
  topics,
  onAdd,
  onToggleCompleted,
  onSetArchived,
}) {
  const [name, setName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const activeTopics = topics.filter((topic) => !topic.is_archived)
  const archivedTopics = topics.filter((topic) => topic.is_archived)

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
            <TopicRow
              key={topic.id}
              topic={topic}
              onToggleCompleted={onToggleCompleted}
              onSetArchived={onSetArchived}
            />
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

      {archivedTopics.length > 0 && (
        <div>
          <button
            type="button"
            className="link-btn"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((shown) => !shown)}
          >
            {showArchived
              ? 'Hide archived topics'
              : `Show archived topics (${archivedTopics.length})`}
          </button>
          {showArchived && (
            <ul className="topic-list">
              {archivedTopics.map((topic) => (
                <TopicRow
                  key={topic.id}
                  topic={topic}
                  onToggleCompleted={onToggleCompleted}
                  onSetArchived={onSetArchived}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
