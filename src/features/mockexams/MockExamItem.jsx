import { Trash2 } from 'lucide-react'
import { formatDateShort, todayLocal } from '../../lib/dates.js'
import { formatPercent } from './mockExamRules.js'

export default function MockExamItem({ exam, label, onDelete }) {
  const date = formatDateShort(exam.exam_date, todayLocal())

  return (
    <li className="exam-row">
      <div className="exam-main">
        <p className="exam-title">{label}</p>
        <p className="muted">
          {date}, {exam.score} of {exam.total_possible}
        </p>
        {exam.notes && <p className="exam-notes">{exam.notes}</p>}
      </div>
      <span className="exam-percent">{formatPercent(exam)}</span>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Delete ${label}, ${date}`}
        onClick={onDelete}
      >
        <Trash2 size={20} aria-hidden="true" />
      </button>
    </li>
  )
}
