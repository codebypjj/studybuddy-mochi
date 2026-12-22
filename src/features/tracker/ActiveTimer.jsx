import { Pause, Play, Square } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import Card from '../../components/ui/Card.jsx'
import { formatClock, getElapsedSeconds } from './timerRules.js'

export default function ActiveTimer({ session, label, nowMs, busy, onPause, onResume, onStop }) {
  const running = session.status === 'running'

  return (
    <Card className="timer-card">
      <p className="timer-label">{label}</p>
      <p className="timer-clock" role="timer">
        {formatClock(getElapsedSeconds(session, nowMs))}
      </p>
      <p className="muted timer-status" role="status">
        {running ? 'Studying' : 'Paused'}
      </p>

      <div className="timer-actions">
        <Button onClick={running ? onPause : onResume} disabled={busy}>
          <span className="btn-content">
            {running ? (
              <Pause size={20} aria-hidden="true" />
            ) : (
              <Play size={20} aria-hidden="true" />
            )}
            {running ? 'Pause' : 'Resume'}
          </span>
        </Button>
        <Button variant="soft" onClick={onStop} disabled={busy}>
          <span className="btn-content">
            <Square size={20} aria-hidden="true" />
            Stop
          </span>
        </Button>
      </div>
    </Card>
  )
}
