import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { completePasswordSetup } from '../services/api.js'
import { NEW_PASSWORD_PATTERN, NEW_PASSWORD_REQUIREMENTS } from '../utils/passwordPolicy.js'
import '../styles/auth.css'

export default function PasswordSetupPage() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('newPassword') || '')
    if (newPassword !== form.get('confirmPassword')) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    setError('')
    try {
      await completePasswordSetup(token, newPassword)
      setCompleted(true)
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
        <p>Choose a personal password to finish setting up your parish account.</p>
        <div className="auth-brand-decoration" aria-hidden="true">✦</div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <span className="eyebrow"><span className="eyebrow-dot" /> SECURE PASSWORD SETUP</span>
          {completed ? (
            <>
              <h2>Password set</h2>
              <p className="auth-intro">Your temporary password has been replaced. Your new password is active, and you can now sign in to Daystar Connect.</p>
              <a className="button button-primary auth-submit" href="/app/signin">Go to sign in</a>
            </>
          ) : (
            <>
              <h2>Choose your password</h2>
              <p className="auth-intro">This one-time link expires after 3 days. {NEW_PASSWORD_REQUIREMENTS}</p>
              {token ? (
                <form className="auth-form" onSubmit={handleSubmit}>
                  <label>
                    New password
                    <span className="password-input-wrap">
                      <input name="newPassword" type={showNewPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} maxLength={256} pattern={NEW_PASSWORD_PATTERN} title={NEW_PASSWORD_REQUIREMENTS} />
                      <button
                        type="button"
                        className="auth-password-toggle"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showNewPassword}
                        onClick={() => setShowNewPassword((visible) => !visible)}
                      >
                        <Icon name={showNewPassword ? 'eye-off' : 'eye'} size={18} />
                      </button>
                    </span>
                  </label>
                  <label>
                    Confirm new password
                    <span className="password-input-wrap">
                      <input name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} maxLength={256} pattern={NEW_PASSWORD_PATTERN} title={NEW_PASSWORD_REQUIREMENTS} />
                      <button
                        type="button"
                        className="auth-password-toggle"
                        aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showConfirmPassword}
                        onClick={() => setShowConfirmPassword((visible) => !visible)}
                      >
                        <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} size={18} />
                      </button>
                    </span>
                  </label>
                  {error && <p className="auth-intro" role="alert">{error}</p>}
                  <button className="button button-primary auth-submit" type="submit" disabled={busy}>
                    {busy ? 'Setting password…' : 'Set password'}
                  </button>
                </form>
              ) : (
                <p className="auth-intro" role="alert">This password setup link is invalid or has already been used. Ask your parish administrator for a new link.</p>
              )}
              {token && <p className="auth-account-note">The link can only be used once. If it has expired, contact your parish administrator for a new one.</p>}
            </>
          )}
        </div>
      </section>
    </main>
  )
}
