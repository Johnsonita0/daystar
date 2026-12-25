import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import CampaignConfirmDialog from '../components/CampaignConfirmDialog.jsx'
import { fetchSeasonalEmailPreview, sendSeasonalEmail } from '../services/api.js'
import '../styles/bulk-sms.css'

export default function AdminSeasonalEmail({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles'])
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [lastResult, setLastResult] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  useToastMessages([
    { key: 'seasonal-email-load-error', message: loadError },
    { key: 'seasonal-email-error', message: actionError },
    { key: 'seasonal-email-sent', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchSeasonalEmailPreview(accessToken, { signal: controller.signal })
      .then(setPreview)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  function sendEmail() {
    if (!preview?.campaignId || !preview.recipientCount || !preview.emailConfigured || sending) return
    setConfirming(true)
  }

  async function confirmSendEmail() {
    setSending(true)
    setActionError('')
    setNotice('')
    setLastResult(null)
    try {
      const result = await sendSeasonalEmail(preview.recipientCount, accessToken)
      setLastResult(result)
      if (result.status === 'sent') {
        setNotice(`Email accepted for ${result.acceptedRecipientCount} recipients.`)
      } else {
        setActionError('This seasonal email was already sent or is currently being sent.')
      }
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSending(false)
      setConfirming(false)
    }
  }

  return (
    <section className="admin-form-card bulk-sms-page" aria-labelledby="seasonal-email-title">
      <header className="admin-department-heading">
        <div>
          <span className="eyebrow">MEMBER COMMUNICATION</span>
          <h2 id="seasonal-email-title">Seasonal Email</h2>
          <p>Preview and send the Christmas or New Year greeting to every unique, valid email address.</p>
        </div>
        <button
          className="button button-outline bulk-sms-refresh"
          disabled={loading || sending}
          onClick={() => setReloadToken((token) => token + 1)}
          type="button"
        >
          {loading ? 'Updating…' : 'Update recipient count'}
        </button>
      </header>

      {loadError ? (
        <div className="admin-message admin-message-error" role="alert">
          {loadError}
          <button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
        </div>
      ) : loading ? (
        <p className="dashboard-loading" role="status">Loading seasonal email recipients…</p>
      ) : !preview?.campaignId ? (
        <p className="bulk-sms-email-empty">No seasonal email campaign is scheduled for today.</p>
      ) : (
        <>
          {!preview.emailConfigured && (
            <p className="admin-message admin-message-error" role="alert">
              Email sending is unavailable. Configure RESEND_API_KEY and RESEND_FROM_EMAIL in the backend environment.
            </p>
          )}
          <dl className="bulk-sms-audience" aria-label="Seasonal email recipient counts">
            <div>
              <dt>User profiles</dt>
              <dd>{preview.profileCount}</dd>
            </div>
            <div>
              <dt>Unique valid email addresses</dt>
              <dd>{preview.recipientCount}</dd>
            </div>
            <div>
              <dt>Excluded profiles</dt>
              <dd>{preview.missingEmailCount + preview.invalidEmailCount + preview.duplicateEmailCount}</dd>
            </div>
          </dl>
          {(preview.missingEmailCount > 0
            || preview.invalidEmailCount > 0
            || preview.duplicateEmailCount > 0) && (
              <p className="bulk-sms-exclusions">
                Excluded from sending:
                {preview.missingEmailCount > 0 && ` ${preview.missingEmailCount} without an email address;`}
                {preview.invalidEmailCount > 0 && ` ${preview.invalidEmailCount} with invalid addresses;`}
                {preview.duplicateEmailCount > 0 && ` ${preview.duplicateEmailCount} duplicate address(es).`}
              </p>
            )}
          {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
          {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
          {lastResult?.status === 'sent' && (
            <p className="bulk-sms-result">
              Provider accepted {lastResult.acceptedRecipientCount} of {lastResult.attemptedRecipientCount} emails.
            </p>
          )}
          <button
            className="button button-primary"
            disabled={sending || !preview.emailConfigured || !preview.recipientCount}
            onClick={sendEmail}
            type="button"
          >
            {sending ? 'Sending email…' : `Send ${preview.campaignTitle.toLowerCase()} to ${preview.recipientCount} recipients`}
          </button>
        </>
      )}
      {confirming && preview && (
        <CampaignConfirmDialog
          title={`Send ${preview.campaignTitle.toLowerCase()}?`}
          description={<>Send the RCCG Daystar branded greeting to <strong>{preview.recipientCount} unique valid email addresses</strong>? Each address receives a separate email.</>}
          note="Profiles with missing, invalid, or duplicate email addresses are excluded."
          confirmLabel="Send email"
          busyLabel="Sending email…"
          recipientCount={preview.recipientCount}
          busy={sending}
          onCancel={() => setConfirming(false)}
          onConfirm={confirmSendEmail}
        />
      )}
    </section>
  )
}
