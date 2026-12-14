import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import {
  DUE_FILTER_OPTIONS,
  PRIORITY_FILTER_OPTIONS,
  STATUS_FILTER_OPTIONS,
  countActiveFilters,
} from './taskFilters.js'

export default function TaskFilters({
  filters,
  subjects,
  tasks,
  shownCount,
  totalCount,
  onChange,
  onReset,
}) {
  const [open, setOpen] = useState(false)
  const activeCount = countActiveFilters(filters)

  // Offer every active subject, plus archived ones that still have tasks,
  // so no task is ever impossible to find.
  const subjectIdsInUse = new Set(tasks.map((task) => task.subject_id).filter(Boolean))
  const subjectOptions = subjects.filter(
    (subject) => !subject.is_archived || subjectIdsInUse.has(subject.id),
  )

  function renderSelect(label, key, options) {
    return (
      <label className="field">
        {label}
        <select value={filters[key]} onChange={(e) => onChange({ ...filters, [key]: e.target.value })}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <div className="task-filters">
      <div className="filters-bar">
        <Button variant="soft" aria-expanded={open} onClick={() => setOpen((isOpen) => !isOpen)}>
          <span className="btn-content">
            <SlidersHorizontal size={18} aria-hidden="true" />
            {activeCount > 0 ? `Filters (${activeCount})` : 'Filters'}
          </span>
        </Button>

        <p className="filters-count muted" role="status">
          Showing {shownCount} of {totalCount} {totalCount === 1 ? 'task' : 'tasks'}
        </p>

        {activeCount > 0 && (
          <button type="button" className="text-btn" onClick={onReset}>
            Reset filters
          </button>
        )}
      </div>

      {open && (
        <div className="filter-panel">
          {renderSelect('Status', 'status', STATUS_FILTER_OPTIONS)}
          {renderSelect('Priority', 'priority', PRIORITY_FILTER_OPTIONS)}
          {renderSelect('Subject', 'subject', [
            { value: 'all', label: 'All subjects' },
            { value: 'none', label: 'No subject' },
            ...subjectOptions.map((subject) => ({
              value: subject.id,
              label: subject.is_archived ? `${subject.name} (archived)` : subject.name,
            })),
          ])}
          {renderSelect('Due date', 'due', DUE_FILTER_OPTIONS)}
        </div>
      )}
    </div>
  )
}
