import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Toast from '../components/Toast.jsx'
import '../styles/auth.css'

export default function LoginPage({ onSignIn, notice, onBack }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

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
          <button type="button" className="auth-back" onClick={onBack}>
            Back to welcome
          </button>
          <span className="eyebrow"><span className="eyebrow-dot" /> RCCG DAYSTAR PARISH</span>
          <h2>Welcome back</h2>
          <p className="auth-intro">Sign in to continue to Daystar Connect.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              Phone number or email
              <input
                type="text"
                name="identifier"
                autoComplete="username"
                required
                placeholder="Email or +country code phone"
              />
              <span className="auth-field-hint">Use your full phone number with country code.</span>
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

          <p className="auth-account-note">
            Need to join Daystar? <a href="/register">Apply for membership</a>. Accounts are activated by the parish administrator.
          </p>
        </div>
      </section>
      <Toast
        message={toastMessage}
        onDismiss={() => setToastMessage('')}
      />
    </main>
  )
}
