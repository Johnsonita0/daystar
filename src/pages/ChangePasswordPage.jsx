import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { NEW_PASSWORD_REQUIREMENTS, validateNewPassword } from '../utils/passwordPolicy.js'
import '../styles/auth.css'

export default function ChangePasswordPage({ onChangePassword, onSignOut }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  useToastMessages([{ key: 'password-error', message: error }])

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = form.get('newPassword')
    const passwordError = validateNewPassword(newPassword)
    if (passwordError) {
      setError(passwordError)
      return
    }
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
          {error && <p className="auth-form-error" role="alert">{error}</p>}
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              New password
              <span className="password-input-wrap">
                <input name="newPassword" type={showNewPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} maxLength={256} />
                <button type="button" className="auth-password-toggle" aria-label={showNewPassword ? 'Hide password' : 'Show password'} aria-pressed={showNewPassword} onClick={() => setShowNewPassword((visible) => !visible)}>
                  <Icon name={showNewPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
              </span>
            </label>
            <label>
              Confirm new password
              <span className="password-input-wrap">
                <input name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} maxLength={256} />
                <button type="button" className="auth-password-toggle" aria-label={showConfirmPassword ? 'Hide password' : 'Show password'} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword((visible) => !visible)}>
                  <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size={18} />
                </button>
              </span>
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
