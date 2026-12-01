import { useEffect } from 'react'
import '../styles/toast.css'

export default function Toast({ message, type = 'error', onDismiss, duration = 6000 }) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, duration)
    return () => window.clearTimeout(timer)
  }, [duration, message, onDismiss])

  if (!message) return null

  return (
    <div className={`toast toast--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="toast-indicator" aria-hidden="true">{type === 'error' ? '!' : 'i'}</span>
      <p>{message}</p>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss}>×</button>
    </div>
  )
}
