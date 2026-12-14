import { SUMMARY_TO_DUE_FILTER } from './taskFilters.js'
import { UPCOMING_DAYS } from './taskRules.js'

const CHIPS = [
  { key: 'overdue', label: (n) => `${n} overdue` },
  { key: 'dueToday', label: (n) => `${n} due today` },
  { key: 'upcoming', label: (n) => `${n} in the next ${UPCOMING_DAYS} days` },
]

// Always shows the real counts of unfinished tasks, whatever the list is filtered to.
// Each chip is a shortcut: it applies one due-date filter (and resets the others).
// Pressing the active chip again clears it.
export default function TaskSummary({ summary, activeDueFilter, onSelect }) {
  const nothingPending = CHIPS.every((chip) => summary[chip.key] === 0)

  if (nothingPending) {
    return (
      <p className="muted summary-empty" role="status">
        Nothing is overdue, due today, or due in the next {UPCOMING_DAYS} days.
      </p>
    )
  }

  return (
    <div className="summary-strip" role="group" aria-label="Task deadlines">
      {CHIPS.map((chip) => {
        const count = summary[chip.key]
        const dueFilter = SUMMARY_TO_DUE_FILTER[chip.key]
        const isActive = activeDueFilter === dueFilter

        return (
          <button
            key={chip.key}
            type="button"
            className={`summary-chip${chip.key === 'overdue' && count > 0 ? ' is-alert' : ''}`}
            aria-pressed={isActive}
            disabled={count === 0 && !isActive}
            onClick={() => onSelect(isActive ? null : dueFilter)}
          >
            {chip.label(count)}
          </button>
        )
      })}
    </div>
  )
}
