import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import MockExamForm from '../features/mockexams/MockExamForm.jsx'
import MockExamItem from '../features/mockexams/MockExamItem.jsx'
import { createMockExam, deleteMockExam } from '../features/mockexams/mockExams.api.js'
import {
  MOCK_EXAM_NOT_FOUND_CODE,
  MOCK_EXAM_SAVED_NOT_LOADED_CODE,
  formatPercent,
} from '../features/mockexams/mockExamRules.js'
import { useMockExams } from '../features/mockexams/useMockExams.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import '../features/tasks/tasks.css'
import '../features/mockexams/mockexams.css'

export default function MockExamsPage() {
  const { exams, loading, error, reload, addExam, removeExam } = useMockExams()
  const {
    subjects,
    loading: subjectsLoading,
    error: subjectsError,
    reload: reloadSubjects,
  } = useSubjects()
  const { topics, error: topicsError, reload: reloadTopics } = useTopics()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')
  const [deleting, setDeleting] = useState(null) // the exam waiting for confirmation
  const [busy, setBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const activeSubjects = subjects.filter((subject) => !subject.is_archived)
  // Newest first, including exams added since the list was loaded.
  const sorted = [...exams].sort(
    (a, b) => b.exam_date.localeCompare(a.exam_date) || b.created_at.localeCompare(a.created_at),
  )

  function describe(exam) {
    const subject = subjects.find((s) => s.id === exam.subject_id)?.name ?? 'Mock exam'
    const topic = topics.find((t) => t.id === exam.topic_id)?.name
    return topic ? `${subject}: ${topic}` : subject
  }

  async function handleCreate(fields, incorrectTopicIds) {
    setNotice('')
    try {
      const created = await createMockExam(fields, incorrectTopicIds)
      addExam(created)
      setShowForm(false)
      setNotice(`Saved: ${formatPercent(created)}.`)
    } catch (err) {
      console.error('Could not save the mock exam:', err)
      if (err.code === MOCK_EXAM_SAVED_NOT_LOADED_CODE) {
        setShowForm(false)
        reload()
        setNotice('Your exam was saved. The list is being refreshed.')
        return
      }
      // A database refusal has an error code. A lost connection has none, so the
      // exam may or may not have been saved.
      if (!err.code) {
        reload()
        return 'The connection failed. Check your history before saving again.'
      }
      return 'Could not save the exam. Please try again.'
    }
  }

  async function handleDelete() {
    setBusy(true)
    setDeleteError('')
    setNotice('')
    try {
      await deleteMockExam(deleting.id)
      removeExam(deleting.id)
      setDeleting(null)
    } catch (err) {
      console.error('Could not delete the mock exam:', err)
      if (err.code === MOCK_EXAM_NOT_FOUND_CODE) {
        setDeleting(null)
        reload()
        setNotice('That exam was already deleted, so the list was refreshed.')
      } else {
        setDeleteError('Could not delete the exam. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  function renderAdd() {
    if (subjectsLoading) return <p className="muted">Loading your subjects...</p>

    if (subjectsError) {
      return (
        <div role="alert">
          <p className="form-error">Could not load your subjects.</p>
          <Button variant="soft" onClick={reloadSubjects}>
            Try again
          </Button>
        </div>
      )
    }

    if (activeSubjects.length === 0) {
      return (
        <p className="muted">
          Add a subject in <Link to="/subjects">Subjects &amp; Topics</Link> to record an exam.
        </p>
      )
    }

    if (showForm) {
      return (
        <MockExamForm
          subjects={activeSubjects}
          topics={topics}
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
        />
      )
    }

    return (
      <Button onClick={() => setShowForm(true)}>
        <span className="btn-content">
          <Plus size={20} aria-hidden="true" />
          Add mock exam
        </span>
      </Button>
    )
  }

  function renderHistory() {
    if (loading) return <p className="muted">Loading your mock exams...</p>

    if (error) {
      return (
        <div role="alert">
          <p className="form-error">Could not load your mock exams.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )
    }

    if (sorted.length === 0) return <p className="muted">No mock exams yet.</p>

    return (
      <ul className="exam-list">
        {sorted.map((exam) => (
          <MockExamItem
            key={exam.id}
            exam={exam}
            label={describe(exam)}
            exams={exams}
            topics={topics}
            onDelete={() => {
              setDeleteError('')
              setDeleting(exam)
            }}
          />
        ))}
      </ul>
    )
  }

  return (
    <div>
      <h1>Mock Exams</h1>

      {topicsError && (
        <p className="form-error" role="alert">
          Could not load your topics.{' '}
          <button type="button" className="text-btn" onClick={reloadTopics}>
            Try again
          </button>
        </p>
      )}

      <div className="exam-add">{renderAdd()}</div>

      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}

      {renderHistory()}

      {deleting && (
        <ConfirmDialog
          title="Delete this mock exam?"
          message={`${describe(deleting)}, ${formatPercent(deleting)}. This cannot be undone.`}
          busyLabel="Deleting..."
          busy={busy}
          errorMessage={deleteError}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  )
}
