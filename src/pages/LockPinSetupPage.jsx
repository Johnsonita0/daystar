import { useState } from 'react'
import '../styles/lock-screen.css'

export default function LockPinSetupPage({ user, onSavePin, onSignOut }) {
  const [pin, setPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submitPin(event) {
    event.preventDefault()
    if (!/^\d{4}$/.test(pin) || !/^\d{4}$/.test(confirmPin)) {
      setError('Enter a four-digit PIN in both fields.')
      return
    }
    if (pin !== confirmPin) {
      setError('The PINs do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onSavePin(pin)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="account-lock-screen">
      <section className="account-lock-panel account-pin-setup-panel">
        <span className="eyebrow">FIRST SIGN-IN SECURITY</span>
        <h1>Create your lock PIN</h1>
        <p className="account-lock-name">{user.displayName}, create a four-digit PIN for your Daystar workspace.</p>
        <form className="account-lock-form" onSubmit={submitPin}>
          <label htmlFor="new-lock-pin">Four-digit PIN</label>
          <input
            id="new-lock-pin"
            className="account-lock-pin"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            pattern="[0-9]{4}"
            maxLength={4}
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
            autoFocus
            required
          />
          <label htmlFor="confirm-lock-pin">Confirm PIN</label>
          <input
            id="confirm-lock-pin"
            className="account-lock-pin"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            pattern="[0-9]{4}"
            maxLength={4}
            value={confirmPin}
            onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, '').slice(0, 4))}
            required
          />
          {error && <p className="account-lock-error" role="alert">{error}</p>}
          <button className="button button-primary account-lock-submit" type="submit" disabled={busy || pin.length !== 4 || confirmPin.length !== 4}>
            {busy ? 'Saving PIN…' : 'Create lock PIN'}
          </button>
        </form>
        <button className="account-lock-signout" type="button" onClick={onSignOut}>Sign out</button>
      </section>
    </main>
  )
}