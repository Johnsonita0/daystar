import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchBulkSmsPreview, sendBulkSmsToMembers } from '../services/api.js'
import '../styles/bulk-sms.css'

export default function AdminBulkSms({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles'])
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [lastResult, setLastResult] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'bulk-sms-load-error', message: loadError },
    { key: 'bulk-sms-action-error', message: actionError },
    { key: 'bulk-sms-sent', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchBulkSmsPreview(accessToken, { signal: controller.signal })
      .then(setPreview)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function sendMessage(event) {
    event.preventDefault()
    if (!preview?.recipientCount || !preview.smsConfigured || sending) return
    const confirmed = window.confirm(
      `Send this SMS to ${preview.recipientCount} active members who opted in? This may incur provider charges.`,
    )
    if (!confirmed) return

    setSending(true)
    setActionError('')
    setNotice('')
    setLastResult(null)
    try {
      const result = await sendBulkSmsToMembers({
        message,
        expectedRecipientCount: preview.recipientCount,
      }, accessToken)
      setLastResult(result)
      if (result.acceptedRecipientCount === result.attemptedRecipientCount) {
        setNotice(`SMS accepted for ${result.acceptedRecipientCount} opted-in members.`)
      } else {
        setActionError(`The provider accepted ${result.acceptedRecipientCount} of ${result.attemptedRecipientCount} recipients. Check the provider delivery report before retrying.`)
      }
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="admin-form-card bulk-sms-page" aria-labelledby="bulk-sms-title">
      <header className="admin-department-heading">
        <div>
          <span className="eyebrow">MEMBER COMMUNICATION</span>
          <h2 id="bulk-sms-title">Bulk SMS</h2>
          <p>Send one message to active members who have opted in to parish SMS.</p>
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
        <p className="dashboard-loading" role="status">Loading the active member audience…</p>
      ) : (
        <>
          {!preview?.smsConfigured && (
            <p className="admin-message admin-message-error" role="alert">
              SMS sending is unavailable. Configure {preview?.missingConfig?.join(', ')} in the backend environment.
            </p>
          )}

          <dl className="bulk-sms-audience" aria-label="Bulk SMS recipient counts">
            <div>
              <dt>Active members</dt>
              <dd>{preview?.activeMemberCount ?? 0}</dd>
            </div>
            <div>
              <dt>Opted in</dt>
              <dd>{preview?.optedInCount ?? 0}</dd>
            </div>
            <div>
              <dt>Unique eligible numbers</dt>
              <dd>{preview?.recipientCount ?? 0}</dd>
            </div>
          </dl>

          {(preview?.missingPhoneCount > 0
            || preview?.invalidPhoneCount > 0
            || preview?.duplicatePhoneCount > 0) && (
              <p className="bulk-sms-exclusions">
                Excluded from sending:
                {preview.missingPhoneCount > 0 && ` ${preview.missingPhoneCount} opted-in member(s) without a phone number;`}
                {preview.invalidPhoneCount > 0 && ` ${preview.invalidPhoneCount} with invalid phone numbers;`}
                {preview.duplicatePhoneCount > 0 && ` ${preview.duplicatePhoneCount} duplicate number(s).`}
              </p>
            )}

          {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
          {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
          {lastResult && (
            <p className="bulk-sms-result">
              Provider accepted {lastResult.acceptedRecipientCount} of {lastResult.attemptedRecipientCount} messages.
            </p>
          )}

          <form className="bulk-sms-form" onSubmit={sendMessage}>
            <label className="admin-field">
              <span>Message</span>
              <textarea
                maxLength={480}
                onChange={(event) => setMessage(event.target.value)}
                required
                rows={5}
                value={message}
              />
              <small>{message.length}/480 characters. One message is sent to each unique opted-in number.</small>
            </label>
            <p className="bulk-sms-consent-note">
              Workers, pastorate, inactive members, members who opted out, and invalid or duplicate numbers are excluded.
            </p>
            <button
              className="button button-primary"
              disabled={
                sending
                || !preview?.smsConfigured
                || !preview?.recipientCount
                || !message.trim()
                || message.length > 480
              }
              type="submit"
            >
              {sending ? 'Sending SMS…' : `Send to ${preview?.recipientCount ?? 0} members`}
            </button>
          </form>
        </>
      )}
    </section>
  )
}
