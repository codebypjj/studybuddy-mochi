import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import {
  buildPlanChange,
  getPlanWarning,
  planToFormValues,
  validatePlanInput,
} from '../tasks/plannerRules.js'

// Inline panel for choosing a planned date and optional times.
// The row owns busy and the server error. This only holds the typed values and
// its own validation message. It never touches due_date.
export default function PlanPanel({ task, defaultDate, busy, onSubmit, onCancel }) {
  const [form, setForm] = useState(() =>
    task.planned_date ? planToFormValues(task) : { date: defaultDate, start: '', end: '' },
  )
  const [localError, setLocalError] = useState('')

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setLocalError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    const { value, error } = validatePlanInput(form)
    if (error) {
      setLocalError(error)
      return
    }
    onSubmit(value)
  }

  const warning = getPlanWarning(task, form.date)

  return (
    <form className="plan-panel" onSubmit={handleSubmit}>
      <label className="field">
        Planned date
        <input
          type="date"
          value={form.date}
          disabled={busy}
          onChange={(e) => updateField('date', e.target.value)}
        />
      </label>

      <div className="plan-times">
        <label className="field">
          Start time (optional)
          <input
            type="time"
            value={form.start}
            disabled={busy}
            onChange={(e) => updateField('start', e.target.value)}
          />
        </label>
        <label className="field">
          End time (optional)
          <input
            type="time"
            value={form.end}
            disabled={busy}
            onChange={(e) => updateField('end', e.target.value)}
          />
        </label>
      </div>

      {warning && <p className="muted">{warning}</p>}

      {localError && (
        <p className="form-error" role="alert">
          {localError}
        </p>
      )}

      <div className="plan-panel-actions">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Save plan'}
        </Button>
        <button type="button" className="text-btn" disabled={busy} onClick={onCancel}>
          Cancel
        </button>
        {task.planned_date && (
          <button
            type="button"
            className="text-btn"
            disabled={busy}
            onClick={() => onSubmit(buildPlanChange(null, null, null))}
          >
            Remove from plan
          </button>
        )}
      </div>
    </form>
  )
}

