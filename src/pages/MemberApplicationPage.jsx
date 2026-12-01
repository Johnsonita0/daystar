import { useState } from 'react'
import { submitMemberApplication } from '../services/api.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/auth.css'

export default function MemberApplicationPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  useToastMessages([
    { key: 'application-error', message: error },
    {
      key: 'application-success',
      message: submitted ? 'Membership application received for parish review.' : '',
      type: 'success',
    },
  ])

  async function handleSubmit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setError('')
    try {
      await submitMemberApplication({
        displayName: form.get('displayName'),
        email: form.get('email'),
        phone: form.get('phone'),
        message: form.get('message'),
      })
      formElement.reset()
      setSubmitted(true)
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
        <h1>Welcome to<br />the family.</h1>
        <p>Share your details and the parish team will review your membership application.</p>
        <div className="auth-brand-decoration" aria-hidden="true">✦</div>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <a className="auth-back auth-back-link" href="/">Back to welcome</a>
          <span className="eyebrow"><span className="eyebrow-dot" /> RCCG DAYSTAR PARISH</span>
          {submitted ? (
            <div className="auth-success-panel" role="status">
              <h2>Application received</h2>
              <p className="auth-intro">
                The parish administrator will review your details. An account is created only after approval,
                and the parish team will share your temporary sign-in details with you.
              </p>
              <a className="button button-primary auth-submit auth-return-link" href="/">Return to welcome</a>
            </div>
          ) : (
            <>
              <h2>Apply for membership</h2>
              <p className="auth-intro">This form does not create an account or dashboard.</p>
              <form className="auth-form" onSubmit={handleSubmit}>
                <label>
                  Full name
                  <input name="displayName" autoComplete="name" required minLength={2} maxLength={80} />
                </label>
                <label>
                  Email address <span className="auth-field-hint">Email or phone is required.</span>
                  <input name="email" type="email" autoComplete="email" maxLength={254} />
                </label>
                <label>
                  Phone number <span className="auth-field-hint">Use the international format, e.g. +234…</span>
                  <input name="phone" type="tel" autoComplete="tel" maxLength={24} />
                </label>
                <label>
                  Additional information (optional)
                  <textarea name="message" maxLength={1000} rows={3} />
                </label>
                <button className="button button-primary auth-submit" type="submit" disabled={busy}>
                  {busy ? 'Submitting…' : 'Submit application'}
                </button>
              </form>
              <p className="auth-account-note">
                Already have an account? <a href="/">Sign in</a>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
