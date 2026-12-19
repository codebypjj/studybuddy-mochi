import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { getQuickReschedules, validateRescheduleDate } from './taskReschedule.js'

// Inline panel for moving a task's due date.
// The row owns "busy", the server error, and open/closed state. This component
// only holds the typed date and its own validation message.
export default function ReschedulePanel({
  currentDate,
  today,
  busy,
  error,
  onSubmit,
  onCancel,
}) {
  const inputId = useId()
  const [typedDate, setTypedDate] = useState('')
  const [localError, setLocalError] = useState('')

  const quickOptions = getQuickReschedules(today)

  function submit(dateString) {
    if (busy) return
    const result = validateRescheduleDate(dateString, today)
    if (result.error) {
      setLocalError(result.error)
      return
    }
    setLocalError('')
    onSubmit(result.value)
  }

  function handleFormSubmit(e) {
    e.preventDefault()
    submit(typedDate)
  }

  const shownError = localError || error

  return (
    <form className="reschedule-panel" onSubmit={handleFormSubmit}>
      <div className="reschedule-quick">
        {quickOptions.map((option) => (
          <Button
            key={option.key}
            variant="soft"
            disabled={busy || option.date === currentDate}
            onClick={() => submit(option.date)}
          >
            {option.label}
          </Button>
        ))}
      </div>

      <div className="reschedule-custom">
        <div className="field">
          <label htmlFor={inputId}>Or pick a date</label>
          <input
            id={inputId}
            type="date"
            min={today}
            value={typedDate}
            disabled={busy}
            onChange={(e) => {
              setTypedDate(e.target.value)
              setLocalError('')
            }}
          />
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Set date'}
        </Button>
        <button type="button" className="text-btn" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>

      {shownError && (
        <p className="form-error" role="alert">
          {shownError}
        </p>
      )}
    </form>
  )
}
