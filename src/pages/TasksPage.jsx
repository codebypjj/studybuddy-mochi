import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import TaskForm from '../features/tasks/TaskForm.jsx'
import TaskItem from '../features/tasks/TaskItem.jsx'
import { createTask } from '../features/tasks/tasks.api.js'
import { sortTasks } from '../features/tasks/taskRules.js'
import { useTasks } from '../features/tasks/useTasks.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import { todayLocal } from '../lib/dates.js'
import '../features/tasks/tasks.css'

export default function TasksPage() {
  const { tasks, loading, error, reload } = useTasks()
  const { subjects, error: subjectsError } = useSubjects()
  const { topics, error: topicsError } = useTopics()
  const [showForm, setShowForm] = useState(false)

  const today = todayLocal()
  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks])

  // Look up names by id so each row can show "Subject > Topic".
  const subjectNames = useMemo(
    () => Object.fromEntries(subjects.map((subject) => [subject.id, subject.name])),
    [subjects],
  )
  const topicNames = useMemo(
    () => Object.fromEntries(topics.map((topic) => [topic.id, topic.name])),
    [topics],
  )

  async function handleCreate(fields) {
    await createTask(fields)
    reload()
    setShowForm(false)
  }

  return (
    <div>
      <div className="page-header">
        <h1>My Tasks</h1>
        <Button onClick={() => setShowForm((open) => !open)}>
          <span className="btn-content">
            <Plus size={20} aria-hidden="true" />
            {showForm ? 'Close' : 'New task'}
          </span>
        </Button>
      </div>

      {showForm && (
        <TaskForm
          subjects={subjects}
          topics={topics}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )}

      {showForm && (subjectsError || topicsError) && (
        <p className="form-error" role="alert">
          Could not load your subjects and topics. You can still add a task without them.
        </p>
      )}

      {loading && <p className="muted">Loading your tasks...</p>}

      {!loading && error && (
        <div role="alert">
          <p className="form-error">Could not load your tasks.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && sortedTasks.length === 0 && (
        <div className="empty-state">
          <Mascot size={72} title="" />
          <p className="muted">No tasks yet. Tap &ldquo;New task&rdquo; to add your first one.</p>
        </div>
      )}

      {!loading && !error && sortedTasks.length > 0 && (
        <ul className="task-list">
          {sortedTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              today={today}
              subjectName={subjectNames[task.subject_id]}
              topicName={topicNames[task.topic_id]}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
