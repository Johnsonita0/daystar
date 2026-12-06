import { useState } from 'react'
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
          <label htmlFor="account-lock-pin">Enter your four-digit PIN</label>
          <input
            id="account-lock-pin"
            className="account-lock-pin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{4}"
            maxLength={4}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
            autoFocus
            required
          />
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