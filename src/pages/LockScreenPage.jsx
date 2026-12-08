import { useState } from 'react'
import PinCodeInput from '../components/PinCodeInput.jsx'
import { verifyLockPin } from '../services/api.js'
import '../styles/lock-screen.css'

export default function LockScreenPage({ user, accessToken, onUnlock, onSignOut }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)

  async function submitPin(event) {
    event.preventDefault()
    if (!/^\d{4}$/.test(pin)) {
      setError('Enter your four-digit lock PIN.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyLockPin(pin, accessToken)
      onUnlock()
    } catch (requestError) {
      setPin('')
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="account-lock-screen">
      <section className="account-lock-panel">
        {user.avatarUrl && !avatarFailed
          ? <img className="account-lock-avatar" src={user.avatarUrl} alt="" onError={() => setAvatarFailed(true)} />
          : <span className="account-lock-avatar account-lock-avatar-fallback" aria-hidden="true">{(user.displayName || 'U').trim().charAt(0).toUpperCase()}</span>}
        <span className="eyebrow">DAYSTAR CONNECT</span>
        <h1>Workspace locked</h1>
        <p className="account-lock-name">{user.displayName}</p>
        <form className="account-lock-form" onSubmit={submitPin}>
          <PinCodeInput id="account-lock-pin" label="Enter your four-digit PIN" value={pin} onChange={setPin} autoFocus autoComplete="one-time-code" />
          {error && <p className="account-lock-error" role="alert">{error}</p>}
          <button className="button button-primary account-lock-submit" type="submit" disabled={busy || pin.length !== 4}>
            {busy ? 'Checking…' : 'Unlock workspace'}
          </button>
        </form>
        <button className="account-lock-signout" type="button" onClick={onSignOut}>Sign out</button>
      </section>
    </main>
  )
}