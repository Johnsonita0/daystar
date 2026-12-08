import { useEffect, useId, useRef } from 'react'

export default function BirthdaySmsConfirmDialog({ member, busy, onCancel, onConfirm }) {
  const dialogRef = useRef(null)
  const cancelButtonRef = useRef(null)
  const cancelAction = useRef(onCancel)
  const busyState = useRef(busy)
  const titleId = useId()
  const descriptionId = useId()
  cancelAction.current = onCancel
  busyState.current = busy

  useEffect(() => {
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
  }, [])

  return (
    <div
      className="birthday-sms-confirm-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <section
        className="birthday-sms-confirm-dialog"
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={busy}
      >
        <header className="birthday-sms-confirm-header">
          <span className="eyebrow">MEMBER CARE</span>
          <h2 id={titleId}>Send birthday SMS?</h2>
        </header>
        <div className="birthday-sms-confirm-body">
          <p id={descriptionId}>
            Send a birthday SMS to <strong>{member.displayName}</strong>? The member must have opted in to parish SMS.
          </p>
          <p className="birthday-sms-confirm-note">Sending a text will use your BulkSMS wallet balance.</p>
          <footer className="birthday-sms-confirm-actions">
            <button
              className="button button-outline"
              type="button"
              ref={cancelButtonRef}
              disabled={busy}
              onClick={onCancel}
            >Cancel</button>
            <button className="button button-primary" type="button" disabled={busy} onClick={onConfirm}>
              {busy ? 'Sending SMS…' : 'Send SMS'}
            </button>
          </footer>
        </div>
      </section>
    </div>
  )
}
