import { useEffect, useId, useRef } from 'react'
import Button from './Button.jsx'
import './ConfirmDialog.css'

// A reusable "are you sure?" dialog built on the native <dialog> element, which
// gives us focus trapping, Escape-to-close and a dimmed backdrop for free.
// It is open for as long as it is mounted: render it only while confirming.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Working...',
  busy = false,
  errorMessage = '',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  // Escape fires "cancel". We stop the browser closing it on its own so React
  // stays in charge, and ignore it while a request is running.
  function handleCancel(event) {
    event.preventDefault()
    if (!busy) onCancel()
  }

  // A click on the dimmed backdrop lands on the <dialog> element itself.
  // (The padding lives on an inner div, so clicks inside never match this.)
  function handleClick(event) {
    if (event.target === event.currentTarget && !busy) onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleClick}
    >
      <div className="confirm-body">
        <h2 id={titleId} className="confirm-title">
          {title}
        </h2>
        <p className="confirm-message">{message}</p>

        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}

        <div className="confirm-actions">
          {/* Cancel comes first so it receives focus: the safe choice is the default. */}
          <Button variant="soft" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
