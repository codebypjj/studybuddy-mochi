import { formatTimeRange } from '../reviewcenter/reviewSessionRules.js'

// A read-only official review-center session inside the Planner. It has no checkbox,
// status or plan button: sessions are managed on the Review Center Schedule page.
export default function PlannerSessionRow({ session, subjectName, topicName }) {
  return (
    <li className="planner-session">
      <p className="planner-session-when">{formatTimeRange(session)}</p>
      <p className="planner-session-title">{session.title}</p>
      <div className="task-meta">
        {subjectName && (
          <span>
            {subjectName}
            {topicName ? ` \u203A ${topicName}` : ''}
          </span>
        )}
        {session.location && <span>{session.location}</span>}
      </div>
    </li>
  )
}
