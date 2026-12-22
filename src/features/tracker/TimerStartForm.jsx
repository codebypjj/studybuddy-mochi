import { useState } from 'react'
import { Play } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'

// `subjects` are the active ones only.
export default function TimerStartForm({ subjects, topics, busy, onStart }) {
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')

  const topicOptions = topics.filter(
    (topic) => topic.subject_id === subjectId && !topic.is_archived,
  )

  function handleSubmit(event) {
    event.preventDefault()
    onStart(subjectId, topicId)
  }

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <label className="field span-2">
        Subject
        <select
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value)
            setTopicId('')
          }}
        >
          <option value="">Choose a subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field span-2">
        Topic (optional)
        <select value={topicId} disabled={!subjectId} onChange={(e) => setTopicId(e.target.value)}>
          <option value="">{subjectId ? 'No topic' : 'Choose a subject first'}</option>
          {topicOptions.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>
      </label>

      <div className="form-actions span-2">
        <Button type="submit" disabled={busy}>
          <span className="btn-content">
            <Play size={20} aria-hidden="true" />
            {busy ? 'Starting...' : 'Start timer'}
          </span>
        </Button>
      </div>
    </form>
  )
}
