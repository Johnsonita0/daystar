import { useEffect, useId, useRef } from 'react'
import '../styles/stop-stream-dialog.css'

export default function StopStreamDialog({ open, busy, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)
  const cancelAction = useRef(onCancel)
  const busyState = useRef(busy)
  const titleId = useId()
  const descriptionId = useId()
  cancelAction.current = onCancel
  busyState.current = busy

  useEffect(() => {
    if (!open) return undefined
    const previousFocus = document.activeElement
    cancelButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!busyState.current) cancelAction.current()
        return
      }
      if (event.key !== 'Tab') return
      const buttons = dialogRef.current?.querySelectorAll('button:not(:disabled)')
      if (!buttons?.length) return
      const firstButton = buttons[0]
      const lastButton = buttons[buttons.length - 1]
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault()
        lastButton.focus()
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault()
        firstButton.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="stop-stream-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <section
        className="stop-stream-dialog"
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={busy}
      >
        <span className="eyebrow">ONLINE SERVICE</span>
        <h2 id={titleId}>Stop live stream?</h2>
        <p id={descriptionId}>
          This marks the service offline in Daystar for everyone. It will not end a broadcast on YouTube, Facebook, or Instagram.
        </p>
        {error && <p className="stop-stream-dialog-error" role="alert">{error}</p>}
        <footer className="stop-stream-dialog-actions">
          <button
            className="button button-outline"
            type="button"
            ref={cancelButtonRef}
            disabled={busy}
            onClick={onCancel}
          >Cancel</button>
          <button
            className="button stop-stream-dialog-confirm"
            type="button"
            disabled={busy}
            onClick={onConfirm}
          >{busy ? 'Stopping…' : 'Stop stream'}</button>
        </footer>
      </section>
    </div>
  )
}