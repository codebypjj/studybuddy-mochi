import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Mascot from '../components/mascot/Mascot.jsx'
import SubjectForm from '../features/subjects/SubjectForm.jsx'
import SubjectItem from '../features/subjects/SubjectItem.jsx'
import {
  createSubject,
  renameSubject,
  setSubjectArchived,
} from '../features/subjects/subjects.api.js'
import { useSubjects } from '../features/subjects/useSubjects.js'
import '../features/subjects/subjects.css'

export default function SubjectsPage() {
  const { subjects, loading, error, reload } = useSubjects()
  const [showArchived, setShowArchived] = useState(false)

  async function handleCreate(name) {
    await createSubject(name)
    reload()
  }

  async function handleRename(id, name) {
    await renameSubject(id, name)
    reload()
  }

  async function handleSetArchived(id, isArchived) {
    await setSubjectArchived(id, isArchived)
    reload()
  }

  const activeSubjects = subjects.filter((subject) => !subject.is_archived)
  const archivedSubjects = subjects.filter((subject) => subject.is_archived)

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
          <p className="muted">
            {archivedSubjects.length === 0
              ? 'No subjects yet. Add your first one above to get started.'
              : 'No active subjects. Add one above, or restore an archived one.'}
          </p>
        </div>
      )}

      {!loading && !error && activeSubjects.length > 0 && (
        <ul className="subject-list">
          {activeSubjects.map((subject) => (
            <SubjectItem
              key={subject.id}
              subject={subject}
              onRename={handleRename}
              onSetArchived={handleSetArchived}
            />
          ))}
        </ul>
      )}

      {!loading && !error && archivedSubjects.length > 0 && (
        <div>
          <button
            type="button"
            className="link-btn"
            onClick={() => setShowArchived((shown) => !shown)}
          >
            {showArchived
              ? 'Hide archived subjects'
              : `Show archived subjects (${archivedSubjects.length})`}
          </button>

          {showArchived && (
            <>
              <h2 className="list-heading">Archived</h2>
              <ul className="subject-list">
                {archivedSubjects.map((subject) => (
                  <SubjectItem
                    key={subject.id}
                    subject={subject}
                    onRename={handleRename}
                    onSetArchived={handleSetArchived}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
