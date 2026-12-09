import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import SubjectForm from '../features/subjects/SubjectForm.jsx'
import { createSubject } from '../features/subjects/subjects.api.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import '../features/subjects/subjects.css'

export default function SubjectsPage() {
  const { subjects, loading, error, reload } = useSubjects()

  async function handleCreate(name) {
    await createSubject(name)
    reload()
  }

  const activeSubjects = subjects.filter((subject) => !subject.is_archived)

  return (
    <div>
      <h1>Subjects &amp; Topics</h1>

      <SubjectForm onCreate={handleCreate} />

      {loading && <p className="muted">Loading your subjects...</p>}

      {!loading && error && (
        <div role="alert">
          <p className="form-error">Could not load your subjects.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {!loading && !error && activeSubjects.length === 0 && (
        <div className="empty-state">
          <Mascot size={72} title="" />
          <p className="muted">No subjects yet. Add your first one above to get started.</p>
        </div>
      )}

      {!loading && !error && activeSubjects.length > 0 && (
        <ul className="subject-list">
          {activeSubjects.map((subject) => (
            <li key={subject.id} className="subject-row">
              {subject.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
