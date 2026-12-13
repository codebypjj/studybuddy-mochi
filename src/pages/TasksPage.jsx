import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import TaskForm from '../features/tasks/TaskForm.jsx'
import TaskItem from '../features/tasks/TaskItem.jsx'
import { createTask, deleteTask, setTaskStatus, updateTask } from '../features/tasks/tasks.api.js'
import { sortTasks, TASK_NOT_FOUND_CODE } from '../features/tasks/taskRules.js'
import { useTasks } from '../features/tasks/useTasks.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import { todayLocal } from '../lib/dates.js'
import '../features/tasks/tasks.css'

export default function TasksPage() {
  const { tasks, loading, error, reload, replaceTask, removeTask } = useTasks()
  const { subjects, error: subjectsError } = useSubjects()
  const { topics, error: topicsError } = useTopics()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')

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

  // Runs a task action. If the task no longer exists (for example it was deleted on
  // another device), refresh the list and say so. The error is passed on so the row
  // can show its own message too.
  async function runTaskAction(action) {
    setNotice('')
    try {
      return await action()
    } catch (err) {
      if (err.code === TASK_NOT_FOUND_CODE) {
        reload()
        setNotice('That task no longer exists, so the list was refreshed.')
      }
      throw err
    }
  }

  async function handleUpdate(id, fields) {
    const saved = await runTaskAction(() => updateTask(id, fields))
    replaceTask(saved)
  }

  async function handleSetStatus(id, status) {
    const saved = await runTaskAction(() => setTaskStatus(id, status))
    replaceTask(saved)
  }

  async function handleDelete(id) {
    await runTaskAction(() => deleteTask(id))
    removeTask(id)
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

      {(subjectsError || topicsError) && (
        <p className="form-error" role="alert">
          Could not load your subjects and topics, so subject names may be missing.
        </p>
      )}

      {notice && (
        <p className="muted" role="status">
          {notice}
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
              subjects={subjects}
              topics={topics}
              today={today}
              subjectName={subjectNames[task.subject_id]}
              topicName={topicNames[task.topic_id]}
              onUpdate={handleUpdate}
              onSetStatus={handleSetStatus}
              onDelete={handleDelete}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
