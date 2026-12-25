import { useEffect, useMemo, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import CampaignConfirmDialog from '../components/CampaignConfirmDialog.jsx'
import {
  fetchBulkSmsPreview,
  fetchSeasonalEmailPreview,
  sendBulkSmsToMembers,
  sendSeasonalEmail,
} from '../services/api.js'
import '../styles/bulk-sms.css'

export default function AdminBulkSms({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles'])
  const [preview, setPreview] = useState(null)
  const [emailPreview, setEmailPreview] = useState(null)
  const [message, setMessage] = useState('')
  const [audienceMode, setAudienceMode] = useState('all')
  const [recipientSearch, setRecipientSearch] = useState('')
  const [selectedRecipientIds, setSelectedRecipientIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [emailLoading, setEmailLoading] = useState(true)
  const [emailSending, setEmailSending] = useState(false)
  const [emailConfirming, setEmailConfirming] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [notice, setNotice] = useState('')
  const [emailNotice, setEmailNotice] = useState('')
  const [lastResult, setLastResult] = useState(null)
  const [lastEmailResult, setLastEmailResult] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const eligibleRecipients = preview?.recipients ?? []
  const selectedRecipients = useMemo(
    () => eligibleRecipients.filter((recipient) => selectedRecipientIds.includes(recipient.id)),
    [eligibleRecipients, selectedRecipientIds],
  )
  const matchingRecipients = useMemo(() => {
    const query = recipientSearch.trim().toLocaleLowerCase()
    if (!query) return eligibleRecipients
    return eligibleRecipients.filter(({ displayName, phone }) => (
      `${displayName} ${phone}`.toLocaleLowerCase().includes(query)
    ))
  }, [eligibleRecipients, recipientSearch])
  const recipientCount = audienceMode === 'all' ? preview?.recipientCount ?? 0 : selectedRecipients.length
  useToastMessages([
    { key: 'bulk-sms-load-error', message: loadError },
    { key: 'bulk-sms-action-error', message: actionError },
    { key: 'bulk-sms-sent', message: notice, type: 'success' },
    { key: 'seasonal-email-error', message: emailError },
    { key: 'seasonal-email-sent', message: emailNotice, type: 'success' },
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

  useEffect(() => {
    const controller = new AbortController()
    setEmailLoading(true)
    setEmailError('')
    fetchSeasonalEmailPreview(accessToken, { signal: controller.signal })
      .then(setEmailPreview)
      .catch((error) => {
        if (error.name !== 'AbortError') setEmailError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setEmailLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function sendMessage(event) {
    event.preventDefault()
    if (!recipientCount || !preview?.smsConfigured || sending) return
    if (audienceMode === 'selected' && selectedRecipients.length !== selectedRecipientIds.length) return
    setConfirming(true)
  }

  async function confirmSendMessage() {
    setSending(true)
    setActionError('')
    setNotice('')
    setLastResult(null)
    try {
      const result = await sendBulkSmsToMembers({
        message,
        audienceMode,
        selectedRecipientIds: audienceMode === 'selected'
          ? selectedRecipients.map(({ id }) => id)
          : [],
        expectedRecipientCount: recipientCount,
      }, accessToken)
      setLastResult(result)
      if (result.acceptedRecipientCount === result.attemptedRecipientCount) {
        setNotice(`SMS accepted for ${result.acceptedRecipientCount} selected recipient${result.acceptedRecipientCount === 1 ? '' : 's'}.`)
      } else {
        setActionError(`The provider accepted ${result.acceptedRecipientCount} of ${result.attemptedRecipientCount} recipients. Check the provider delivery report before retrying.`)
      }
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSending(false)
      setConfirming(false)
    }
  }

  function sendEmail() {
    if (!emailPreview?.campaignId || !emailPreview.recipientCount || !emailPreview.emailConfigured || emailSending) return
    setEmailConfirming(true)
  }

  async function confirmSendEmail() {
    setEmailSending(true)
    setEmailError('')
    setEmailNotice('')
    setLastEmailResult(null)
    try {
      const result = await sendSeasonalEmail(emailPreview.recipientCount, accessToken)
      setLastEmailResult(result)
      if (result.status === 'sent') {
        setEmailNotice(`Email accepted for ${result.acceptedRecipientCount} recipients.`)
      } else {
        setEmailError('This seasonal email was already sent or is currently being sent.')
      }
    } catch (error) {
      setEmailError(error.message)
    } finally {
      setEmailSending(false)
      setEmailConfirming(false)
    }
  }

  return (
    <section className="admin-form-card bulk-sms-page" aria-labelledby="bulk-sms-title">
      <header className="admin-department-heading">
        <div>
          <span className="eyebrow">MEMBER COMMUNICATION</span>
          <h2 id="bulk-sms-title">Bulk SMS</h2>
          <p>Send one message to all profiles regardless of SMS preferences, across all roles and statuses.</p>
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
        <p className="dashboard-loading" role="status">Loading SMS recipients…</p>
      ) : (
        <>
          {!preview?.smsConfigured && (
            <p className="admin-message admin-message-error" role="alert">
              SMS sending is unavailable. Configure {preview?.missingConfig?.join(', ')} in the backend environment.
            </p>
          )}

          <dl className="bulk-sms-audience" aria-label="Bulk SMS recipient counts">
            <div>
              <dt>User profiles</dt>
              <dd>{preview?.profileCount ?? 0}</dd>
            </div>
            <div>
              <dt>Profiles with valid phones</dt>
              <dd>{preview?.validPhoneProfileCount ?? 0}</dd>
            </div>
            <div>
              <dt>Unique eligible numbers</dt>
              <dd>{preview?.recipientCount ?? 0}</dd>
            </div>
          </dl>

          <fieldset className="bulk-sms-target">
            <legend>Who should receive this message?</legend>
            <label>
              <input
                checked={audienceMode === 'all'}
                name="bulk-sms-audience"
                onChange={() => setAudienceMode('all')}
                type="radio"
              />
              <span>All eligible users ({preview?.recipientCount ?? 0})</span>
            </label>
            <label>
              <input
                checked={audienceMode === 'selected'}
                name="bulk-sms-audience"
                onChange={() => setAudienceMode('selected')}
                type="radio"
              />
              <span>Choose specific users ({selectedRecipients.length} selected)</span>
            </label>
          </fieldset>

          {audienceMode === 'selected' && (
            <div className="bulk-sms-recipient-picker">
              <label className="admin-field">
                <span>Search eligible users</span>
                <input
                  autoComplete="off"
                  onChange={(event) => setRecipientSearch(event.target.value)}
                  placeholder="Search by name or phone number"
                  type="search"
                  value={recipientSearch}
                />
              </label>
              {selectedRecipients.length !== selectedRecipientIds.length && (
                <p className="admin-message admin-message-error" role="alert">
                  Some selected users are no longer eligible. Update the recipient count and select them again.
                </p>
              )}
              <div className="bulk-sms-recipient-list" aria-label="Eligible users">
                {matchingRecipients.length ? matchingRecipients.map((recipient) => (
                  <label className="bulk-sms-recipient" key={recipient.id}>
                    <input
                      checked={selectedRecipientIds.includes(recipient.id)}
                      onChange={(event) => setSelectedRecipientIds((current) => (
                        event.target.checked
                          ? [...current, recipient.id]
                          : current.filter((id) => id !== recipient.id)
                      ))}
                      type="checkbox"
                    />
                    <span>
                      <strong>{recipient.displayName}</strong>
                      <small>
                        {recipient.role.replaceAll('_', ' ')} · {recipient.status} · {recipient.phone}
                      </small>
                    </span>
                  </label>
                )) : (
                  <p className="bulk-sms-no-results">No eligible users match this search.</p>
                )}
              </div>
            </div>
          )}

          {(preview?.missingPhoneCount > 0
            || preview?.invalidPhoneCount > 0
            || preview?.duplicatePhoneCount > 0) && (
              <p className="bulk-sms-exclusions">
                Excluded from sending:
                {preview.missingPhoneCount > 0 && ` ${preview.missingPhoneCount} profile(s) without a phone number;`}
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
              <small>{message.length}/480 characters. One message is sent to each unique valid number.</small>
            </label>
            <p className="bulk-sms-consent-note">
              Admin bulk SMS includes all profiles, even if they opted out of SMS. Profiles without valid phones and duplicate numbers are excluded.
            </p>
            <button
              className="button button-primary"
              disabled={
                sending
                || !preview?.smsConfigured
                || !recipientCount
                || !message.trim()
                || message.length > 480
                || (audienceMode === 'selected' && selectedRecipients.length !== selectedRecipientIds.length)
              }
              type="submit"
            >
              {sending ? 'Sending SMS…' : `Send to ${recipientCount} ${audienceMode === 'all' ? 'users' : 'selected users'}`}
            </button>
          </form>
          {confirming && (
            <CampaignConfirmDialog
              title="Send bulk SMS?"
              description={<>Send this message to <strong>{recipientCount} unique valid numbers</strong>? All profiles are included regardless of their SMS preference.</>}
              note="Sending a text may use your BulkSMS wallet balance."
              confirmLabel="Send SMS"
              busyLabel="Sending SMS…"
              recipientCount={recipientCount}
              busy={sending}
              onCancel={() => setConfirming(false)}
              onConfirm={confirmSendMessage}
            />
          )}

          <section className="bulk-sms-email-card" aria-labelledby="seasonal-email-title">
            <header>
              <span className="eyebrow">MEMBER COMMUNICATION</span>
              <h3 id="seasonal-email-title">{emailPreview?.campaignTitle || 'Seasonal email'}</h3>
              <p>Send a church-branded greeting with a festive lights design to each unique, valid email address.</p>
            </header>
            {emailLoading ? (
              <p className="dashboard-loading" role="status">Loading seasonal email recipients…</p>
            ) : emailError ? (
              <p className="admin-message admin-message-error" role="alert">{emailError}</p>
            ) : !emailPreview?.campaignId ? (
              <p className="bulk-sms-email-empty">No seasonal email campaign is scheduled for today.</p>
            ) : (
              <>
                {!emailPreview.emailConfigured && (
                  <p className="admin-message admin-message-error" role="alert">
                    Email sending is unavailable. Configure RESEND_API_KEY and RESEND_FROM_EMAIL in the backend environment.
                  </p>
                )}
                <dl className="bulk-sms-audience" aria-label="Seasonal email recipient counts">
                  <div>
                    <dt>User profiles</dt>
                    <dd>{emailPreview.profileCount}</dd>
                  </div>
                  <div>
                    <dt>Unique valid email addresses</dt>
                    <dd>{emailPreview.recipientCount}</dd>
                  </div>
                  <div>
                    <dt>Excluded profiles</dt>
                    <dd>{emailPreview.missingEmailCount + emailPreview.invalidEmailCount + emailPreview.duplicateEmailCount}</dd>
                  </div>
                </dl>
                {(emailPreview.missingEmailCount > 0
                  || emailPreview.invalidEmailCount > 0
                  || emailPreview.duplicateEmailCount > 0) && (
                    <p className="bulk-sms-exclusions">
                      Excluded from sending:
                      {emailPreview.missingEmailCount > 0 && ` ${emailPreview.missingEmailCount} without an email address;`}
                      {emailPreview.invalidEmailCount > 0 && ` ${emailPreview.invalidEmailCount} with invalid addresses;`}
                      {emailPreview.duplicateEmailCount > 0 && ` ${emailPreview.duplicateEmailCount} duplicate address(es).`}
                    </p>
                  )}
                {emailNotice && <p className="admin-message admin-message-success" role="status">{emailNotice}</p>}
                {lastEmailResult?.status === 'sent' && (
                  <p className="bulk-sms-result">
                    Provider accepted {lastEmailResult.acceptedRecipientCount} of {lastEmailResult.attemptedRecipientCount} emails.
                  </p>
                )}
                <button
                  className="button button-primary"
                  disabled={emailSending || !emailPreview.emailConfigured || !emailPreview.recipientCount}
                  onClick={sendEmail}
                  type="button"
                >
                  {emailSending ? 'Sending email…' : `Send ${emailPreview.campaignTitle.toLowerCase()} to ${emailPreview.recipientCount} recipients`}
                </button>
              </>
            )}
          </section>
          {emailConfirming && emailPreview && (
            <CampaignConfirmDialog
              title={`Send ${emailPreview.campaignTitle.toLowerCase()}?`}
              description={<>Send the RCCG Daystar branded greeting with festive lights to <strong>{emailPreview.recipientCount} unique valid email addresses</strong>? Each address receives a separate email.</>}
              note="Profiles with missing, invalid, or duplicate email addresses are excluded."
              confirmLabel="Send email"
              busyLabel="Sending email…"
              recipientCount={emailPreview.recipientCount}
              busy={emailSending}
              onCancel={() => setEmailConfirming(false)}
              onConfirm={confirmSendEmail}
            />
          )}
        </>
      )}
    </section>
  )
}
