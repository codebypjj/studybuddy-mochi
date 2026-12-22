import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { buildStop, formatDuration } from './timerRules.js'

// Asks about a timer that looks forgotten. Nothing is stopped unless she says so.
export default function UnfinishedPrompt({ session, label, nowMs, busy, onKeep, onStop }) {
  const [choosingEnd, setChoosingEnd] = useState(false)
  const [end, setEnd] = useState('')

  // A datetime-local value has no offset, so it is read as the device's local time.
  const endMs = end ? new Date(end).getTime() : null
  const preview = endMs === null ? null : buildStop(session, nowMs, endMs)

  function handleSubmit(event) {
    event.preventDefault()
    if (preview?.value) onStop(endMs)
  }

  return (
    <Card className="timer-card">
      <h2 className="timer-label">You have an unfinished session</h2>
      <p>
        {label}, started{' '}
        {new Date(session.started_at).toLocaleString([], {
          dateStyle: 'medium',
          timeStyle: 'short',
        })}
        . It is still {session.status}.
      </p>

      {!choosingEnd ? (
        <div className="timer-actions">
          <Button onClick={onKeep} disabled={busy}>
            Keep going
          </Button>
          <Button variant="soft" onClick={() => setChoosingEnd(true)} disabled={busy}>
            Stop session
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <label className="field timer-end">
            When did you stop studying?
            <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </label>

          {preview?.error && (
            <p className="form-error" role="alert">
              {preview.error}
            </p>
          )}
          {preview?.value && (
            <p className="muted">
              This will save {formatDuration(preview.value.accumulated_seconds)}.
            </p>
          )}

          <div className="timer-actions">
            <Button type="submit" disabled={busy || !preview?.value}>
              {busy ? 'Saving...' : 'Save session'}
            </Button>
            <Button variant="soft" onClick={() => setChoosingEnd(false)} disabled={busy}>
              Back
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
