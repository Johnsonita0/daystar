import { useState } from 'react'
import PinCodeInput from '../components/PinCodeInput.jsx'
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
          <PinCodeInput id="new-lock-pin" label="Four-digit PIN" value={pin} onChange={setPin} autoFocus />
          <PinCodeInput id="confirm-lock-pin" label="Confirm PIN" value={confirmPin} onChange={setConfirmPin} />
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