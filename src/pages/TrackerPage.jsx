import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import { useSubjects } from '../features/subjects/useSubjects.js'
import { useTopics } from '../features/subjects/useTopics.js'
import ActiveTimer from '../features/tracker/ActiveTimer.jsx'
import StudyHistory from '../features/tracker/StudyHistory.jsx'
import StudyTotals from '../features/tracker/StudyTotals.jsx'
import TimerStartForm from '../features/tracker/TimerStartForm.jsx'
import UnfinishedPrompt from '../features/tracker/UnfinishedPrompt.jsx'
import {
  pauseSession,
  resumeSession,
  startSession,
  stopSession,
} from '../features/tracker/studySessions.api.js'
import {
  STUDY_SESSION_CHANGED_CODE,
  STUDY_SESSION_NOT_FOUND_CODE,
  buildPause,
  buildResume,
  buildStart,
  buildStop,
  findUnfinished,
  formatDuration,
  needsAttention,
} from '../features/tracker/timerRules.js'
import { useNow } from '../features/tracker/useNow.js'
import { useStudySessions } from '../features/tracker/useStudySessions.js'
import '../features/tasks/tasks.css'
import '../features/tracker/tracker.css'

// Read only when a button is pressed, never while rendering.
const currentTime = () => Date.now()

export default function TrackerPage() {
  const { sessions, loading, error, reload, addSession, replaceSession, removeSession } =
    useStudySessions()
  const {
    subjects,
    loading: subjectsLoading,
    error: subjectsError,
    reload: reloadSubjects,
  } = useSubjects()
  const { topics, error: topicsError, reload: reloadTopics } = useTopics()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [keptId, setKeptId] = useState(null) // she chose "Keep going" for this one

  const session = findUnfinished(sessions)
  const nowMs = useNow(session?.status === 'running')
  const activeSubjects = subjects.filter((subject) => !subject.is_archived)

  const subjectName = subjects.find((s) => s.id === session?.subject_id)?.name ?? 'Study session'
  const topicName = topics.find((t) => t.id === session?.topic_id)?.name
  const label = topicName ? `${subjectName}: ${topicName}` : subjectName

  // `built` is what a timerRules build function returned. `save` writes it.
  async function run(built, save) {
    setNotice('')
    setErrorMessage('')
    if (built.error) {
      setErrorMessage(built.error)
      return
    }

    setBusy(true)
    try {
      await save(built)
    } catch (err) {
      console.error('Could not save the study session:', err)
      if (
        err.code === STUDY_SESSION_CHANGED_CODE ||
        err.code === STUDY_SESSION_NOT_FOUND_CODE
      ) {
        reload()
        setNotice('Your timer changed somewhere else, so it was refreshed.')
      } else {
        setErrorMessage('Could not save. Check your connection and try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  function handleStart(subjectId, topicId) {
    run(buildStart(subjectId, topicId, currentTime()), async ({ value }) => {
      addSession(await startSession(value))
    })
  }

  function handlePause() {
    run(buildPause(session, currentTime()), async (change) => {
      replaceSession(await pauseSession(session.id, change))
    })
  }

  function handleResume() {
    run(buildResume(session, currentTime()), async (change) => {
      replaceSession(await resumeSession(session.id, change))
    })
  }

  function handleStop(endMs) {
    run(buildStop(session, currentTime(), endMs), async (change) => {
      const saved = await stopSession(session.id, change)
      replaceSession(saved)
      setNotice(`Saved ${formatDuration(saved.accumulated_seconds)} of ${subjectName}.`)
    })
  }

  function renderContent() {
    if (loading) return <p className="muted">Loading your timer...</p>

    if (error) {
      return (
        <div role="alert">
          <p className="form-error">Could not load your study sessions.</p>
          <Button variant="soft" onClick={reload}>
            Try again
          </Button>
        </div>
      )
    }

    if (session) {
      if (keptId !== session.id && needsAttention(session, nowMs)) {
        return (
          <UnfinishedPrompt
            key={session.id}
            session={session}
            label={label}
            nowMs={nowMs}
            busy={busy}
            onKeep={() => setKeptId(session.id)}
            onStop={handleStop}
          />
        )
      }
      return (
        <ActiveTimer
          session={session}
          label={label}
          nowMs={nowMs}
          busy={busy}
          onPause={handlePause}
          onResume={handleResume}
          onStop={() => handleStop()}
        />
      )
    }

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
          Add a subject in <Link to="/subjects">Subjects &amp; Topics</Link> to start the timer.
        </p>
      )
    }

    return (
      <TimerStartForm
        subjects={activeSubjects}
        topics={topics}
        busy={busy}
        onStart={handleStart}
      />
    )
  }

  return (
    <div>
      <h1>Study Tracker</h1>

      {topicsError && (
        <p className="form-error" role="alert">
          Could not load your topics.{' '}
          <button type="button" className="text-btn" onClick={reloadTopics}>
            Try again
          </button>
        </p>
      )}
      {notice && (
        <p className="muted" role="status">
          {notice}
        </p>
      )}
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      {renderContent()}
      {!loading && !error && <StudyTotals sessions={sessions} subjects={subjects} />}

      {!loading && !error && (
        <StudyHistory
          sessions={sessions}
          subjects={subjects}
          topics={topics}
          onAdd={addSession}
          onRemove={removeSession}
          onReload={reload}
        />
      )}
    </div>
  )
}
