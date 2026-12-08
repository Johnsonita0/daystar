import { useState } from 'react'
import useToastMessages from '../hooks/useToastMessages.js'
import { NEW_PASSWORD_PATTERN, NEW_PASSWORD_REQUIREMENTS } from '../utils/passwordPolicy.js'
import '../styles/auth.css'

export default function ChangePasswordPage({ onChangePassword, onSignOut }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useToastMessages([{ key: 'password-error', message: error }])

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = form.get('newPassword')
    if (newPassword !== form.get('confirmPassword')) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onChangePassword(newPassword)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <img src="/logo/logo%201.png" alt="RCCG Daystar Parish" />
        <span className="auth-brand-kicker">DAYSTAR CONNECT</span>
        <h1>Your account.<br />Your password.</h1>
        <p>For your security, choose a personal password before entering the parish workspace.</p>
        <div className="auth-brand-decoration" aria-hidden="true">✦</div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <span className="eyebrow"><span className="eyebrow-dot" /> FIRST SIGN-IN SETUP</span>
          <h2>Set a new password</h2>
          <p className="auth-intro">{NEW_PASSWORD_REQUIREMENTS} Your temporary password will stop working after this change.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              New password
              <input name="newPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={256} pattern={NEW_PASSWORD_PATTERN} title={NEW_PASSWORD_REQUIREMENTS} />
            </label>
            <label>
              Confirm new password
              <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={256} pattern={NEW_PASSWORD_PATTERN} title={NEW_PASSWORD_REQUIREMENTS} />
            </label>
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'Updating password…' : 'Save new password'}
            </button>
          </form>
          <p className="auth-account-note">
            <button className="auth-signout-button" type="button" onClick={onSignOut}>Sign out</button> if you need help from the parish administrator.
          </p>
        </div>
      </section>
    </main>
  )
}
