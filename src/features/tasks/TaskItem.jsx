import { PRIORITY_LABELS, STATUS_LABELS, describeDue, getDueState } from './taskRules.js'

export default function TaskItem({ task, subjectName, topicName, today }) {
  const dueState = getDueState(task, today)
  const dueText = describeDue(dueState, task.due_date, today)
  const isDone = task.status === 'completed'

  return (
    <li className={`task-row priority-${task.priority}${isDone ? ' is-done' : ''}`}>
      <p className="task-title">{task.title}</p>

      <div className="task-meta">
        {dueText && <span className={`due-badge due-${dueState.kind}`}>{dueText}</span>}
        <span>{STATUS_LABELS[task.status]}</span>
        <span>{PRIORITY_LABELS[task.priority]} priority</span>
        {subjectName && (
          <span>
            {subjectName}
            {topicName ? ` \u203A ${topicName}` : ''}
          </span>
        )}
      </div>

      {task.notes && <p className="task-notes">{task.notes}</p>}
    </li>
  )
}
