import { useState } from 'react'
import { Archive, ArchiveRestore } from 'lucide-react'

export default function TopicRow({ topic, onToggleCompleted, onSetArchived }) {
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function run(action, failureMessage) {
    setErrorMessage('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      console.error(failureMessage, err)
      setErrorMessage(failureMessage)
    } finally {
      setBusy(false)
    }
  }

  if (topic.is_archived) {
    return (
      <li className="topic-row">
        <div className="topic-row-main">
          <span className="muted topic-name">{topic.name}</span>
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label={`Restore topic ${topic.name}`}
            onClick={() =>
              run(() => onSetArchived(topic.id, false), 'Could not restore the topic.')
            }
          >
            <ArchiveRestore size={20} aria-hidden="true" />
          </button>
        </div>
        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}
      </li>
    )
  }

  return (
    <li className="topic-row">
      <div className="topic-row-main">
        <label className="topic-check">
          <input
            type="checkbox"
            checked={topic.is_completed}
            disabled={busy}
            onChange={(e) =>
              run(
                () => onToggleCompleted(topic.id, e.target.checked),
                'Could not update the topic.',
              )
            }
          />
          <span className={topic.is_completed ? 'topic-name done' : 'topic-name'}>
            {topic.name}
          </span>
        </label>
        <button
          type="button"
          className="icon-btn"
          disabled={busy}
          aria-label={`Archive topic ${topic.name}`}
          onClick={() => run(() => onSetArchived(topic.id, true), 'Could not archive the topic.')}
        >
          <Archive size={20} aria-hidden="true" />
        </button>
      </div>
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}
    </li>
  )
}
