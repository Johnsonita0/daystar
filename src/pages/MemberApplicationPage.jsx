import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { submitMemberApplication } from '../services/api.js'
import { downloadMembershipQrFlyer } from '../utils/membershipQr.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/auth.css'

export default function MemberApplicationPage() {
  const [busy, setBusy] = useState(false)
  const [qrCode, setQrCode] = useState('')
  const [qrError, setQrError] = useState('')
  const [downloadingQr, setDownloadingQr] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const membershipFormUrl = new URL('/register', window.location.origin).toString()

  useEffect(() => {
    let active = true
    QRCode.toDataURL(membershipFormUrl, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 256,
      color: { dark: '#172d3a', light: '#ffffff' },
    })
      .then((image) => {
        if (active) setQrCode(image)
      })
      .catch((qrGenerationError) => {
        if (active) setQrError(`The QR code could not be created: ${qrGenerationError.message}`)
      })
    return () => {
      active = false
    }
  }, [membershipFormUrl])

  async function downloadQrFlyer() {
    if (!qrCode) return
    setDownloadingQr(true)
    setQrError('')
    try {
      await downloadMembershipQrFlyer()
    } catch (downloadError) {
      setQrError(`The QR flyer PDF could not be created: ${downloadError.message}`)
    } finally {
      setDownloadingQr(false)
    }
  }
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
        <div className="auth-membership-qr">
          {qrCode && <img src={qrCode} alt="QR code that opens the Daystar membership form" />}
          <div>
            <strong>Share the membership form</strong>
            <span>Scan to open the application page.</span>
            <button className="button button-outline" type="button" onClick={downloadQrFlyer} disabled={!qrCode || downloadingQr}>
              {downloadingQr ? 'Preparing PDF…' : 'Download QR flyer PDF'}
            </button>
          </div>
        </div>
        {qrError && <p className="auth-membership-qr-error" role="alert">{qrError}</p>}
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
                  Phone number <span className="auth-field-hint">Country code is optional.</span>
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
