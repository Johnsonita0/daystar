import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Toast from '../components/Toast.jsx'
import '../styles/auth.css'

export default function LoginPage({ onSignIn, onRequestCode, onVerifyCode, notice, onBack, onEnterGuest, showBack = true }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [mode, setMode] = useState('password')
  const [codeSent, setCodeSent] = useState(false)
  const [identifier, setIdentifier] = useState('')

  useEffect(() => {
    if (notice) setToastMessage(notice)
  }, [notice])

  async function handleSubmit(event) {
    event.preventDefault()
    setToastMessage('')
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      await onSignIn({
        identifier: formData.get('identifier'),
        password: formData.get('password'),
      })
    } catch (signInError) {
      setToastMessage(signInError.message || 'Unable to sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCodeRequest(event) {
    event.preventDefault()
    setToastMessage('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    const nextIdentifier = String(formData.get('identifier') || '').trim()
    try {
      await onRequestCode(nextIdentifier)
      setIdentifier(nextIdentifier)
      setCodeSent(true)
      setToastMessage('If this account is active, a six-digit sign-in code has been sent.')
    } catch (requestError) {
      setToastMessage(requestError.message || 'Unable to send a sign-in code. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCodeVerification(event) {
    event.preventDefault()
    setToastMessage('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    try {
      await onVerifyCode(identifier, String(formData.get('code') || '').trim())
    } catch (verificationError) {
      setToastMessage(verificationError.message || 'Unable to verify the sign-in code.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setCodeSent(false)
    setToastMessage('')
  }

  return (
    <main className="auth-page">
      <section className="auth-brand-panel">
        <img src="/logo/logo%201.png" alt="RCCG Daystar Parish" />
        <span className="auth-brand-kicker">DAYSTAR CONNECT</span>
        <h1>One family.<br />Growing together.</h1>
        <p>A welcoming place to stay connected with your parish community.</p>
        <div className="auth-brand-decoration" aria-hidden="true">✦</div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          {showBack && (
            <button type="button" className="auth-back" onClick={onBack}>
              Back to welcome
            </button>
          )}
          <span className="eyebrow"><span className="eyebrow-dot" /> RCCG DAYSTAR PARISH</span>
          <h2>Welcome back</h2>
          <p className="auth-intro">Sign in to continue to Daystar Connect.</p>

          <div className="auth-mode-switch" role="group" aria-label="Choose sign-in method">
            <button className={mode === 'password' ? 'is-active' : ''} type="button" onClick={() => changeMode('password')}>Password</button>
            <button className={mode === 'code' ? 'is-active' : ''} type="button" onClick={() => changeMode('code')}>Six-digit code</button>
          </div>

          {mode === 'password' ? (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label>
                Worker ID, phone number, or email
                <input
                  type="text"
                  name="identifier"
                  autoComplete="username"
                  required
                  placeholder="DSW-000001, email or +country code phone"
                />
                <span className="auth-field-hint">Workers can sign in with their Daystar ID, email, or phone.</span>
              </label>
              <label>
                Password
                <span className="password-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    maxLength={256}
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} size={18} />
                  </button>
                </span>
              </label>
              <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          ) : !codeSent ? (
            <form className="auth-form" onSubmit={handleCodeRequest}>
              <label>
                Worker ID, phone number, or email
                <input
                  type="text"
                  name="identifier"
                  autoComplete="username"
                  required
                  placeholder="DSW-000001, email or +country code phone"
                />
                <span className="auth-field-hint">We’ll send a six-digit code to the contact on your account.</span>
              </label>
              <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Sending code…' : 'Send sign-in code'}
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleCodeVerification}>
              <p className="auth-code-hint">Enter the six-digit code sent to the contact on your account for <strong>{identifier}</strong>.</p>
              <label>
                Six-digit code
                <input
                  type="text"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  minLength={6}
                  maxLength={6}
                  required
                  placeholder="000000"
                />
              </label>
              <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Verifying…' : 'Verify and sign in'}
              </button>
              <button className="auth-resend-code" type="button" onClick={() => setCodeSent(false)}>Use a different account or resend</button>
            </form>
          )}

          <p className="auth-account-note">
            Need to join Daystar? <a href="/register">Apply for membership</a>. Accounts are activated by the parish administrator.
          </p>
          <button className="button button-outline auth-guest-button" type="button" onClick={onEnterGuest}>
            Continue as guest
          </button>
        </div>
      </section>
      <Toast
        message={toastMessage}
        onDismiss={() => setToastMessage('')}
      />
    </main>
  )
}
