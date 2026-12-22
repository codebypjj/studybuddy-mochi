import { Trash2 } from 'lucide-react'
import { formatDateShort, todayLocal } from '../../lib/dates.js'
import { findPreviousExam, formatPercent, getChange } from './mockExamRules.js'
import { getRecommendation } from './recommendations.js'

function describeChange(change) {
  if (change === 0) return 'Same score as your previous attempt'
  const points = Math.abs(Math.round(change * 10) / 10)
  const unit = points === 1 ? 'point' : 'points'
  return `${change > 0 ? 'Up' : 'Down'} ${points} ${unit} from your previous attempt`
}

export default function MockExamItem({ exam, label, exams, topics, onDelete }) {
  const date = formatDateShort(exam.exam_date, todayLocal())
  const change = getChange(exam, findPreviousExam(exam, exams))
  const recommendation = getRecommendation(exam)
  const missed = topics
    .filter((topic) => exam.incorrect_topic_ids.includes(topic.id))
    .map((topic) => topic.name)

  return (
    <li className="exam-row">
      <div className="exam-main">
        <p className="exam-title">{label}</p>
        <p className="muted">
          {date}, {exam.score} of {exam.total_possible}
        </p>
        {change !== null && <p className="exam-small">{describeChange(change)}</p>}
        {missed.length > 0 && <p className="exam-small">Missed items in: {missed.join(', ')}</p>}
        {exam.notes && <p className="exam-small">{exam.notes}</p>}

        <details className="exam-next">
          <summary>Next steps: {recommendation.title}</summary>
          <ul>
            {recommendation.actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ul>
          <p className="muted">Based on this one result only.</p>
        </details>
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
