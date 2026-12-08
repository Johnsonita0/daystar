import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchBirthdaySmsSettings, saveBirthdaySmsSettings } from '../services/api.js'

export default function AdminBirthdaySmsSettings({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['birthday_sms_settings'])
  const [settings, setSettings] = useState(null)
  const [enabled, setEnabled] = useState(false)
  const [messageTemplate, setMessageTemplate] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'birthday-sms-load-error', message: loadError },
    { key: 'birthday-sms-action-error', message: actionError },
    { key: 'birthday-sms-saved', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchBirthdaySmsSettings(accessToken, { signal: controller.signal })
      .then((response) => {
        setSettings(response)
        setEnabled(response.enabled)
        setMessageTemplate(response.messageTemplate)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function saveSettings(event) {
    event.preventDefault()
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const saved = await saveBirthdaySmsSettings({ enabled, messageTemplate }, accessToken)
      setSettings(saved)
      setNotice(saved.enabled
        ? 'Automatic birthday SMS is enabled for opted-in members and workers.'
        : 'Automatic birthday SMS is disabled.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-form-card birthday-sms-settings" aria-labelledby="birthday-sms-title">
      <header className="admin-department-heading">
        <div>
          <span className="eyebrow">MEMBER CARE</span>
          <h2 id="birthday-sms-title">Birthday SMS</h2>
          <p>Send a personal birthday text, or enable automatic messages for opted-in members and workers.</p>
        </div>
        <span className={`admin-feature-count${settings?.enabled ? ' birthday-sms-enabled' : ''}`}>
          {settings?.enabled ? 'Automatic on' : 'Automatic off'}
        </span>
      </header>

      {loadError ? (
        <div className="admin-message admin-message-error" role="alert">
          {loadError}
          <button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
        </div>
      ) : loading ? (
        <p className="dashboard-loading" role="status">Loading SMS settings…</p>
      ) : (
        <form className="birthday-sms-settings-form" onSubmit={saveSettings}>
          {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
          {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
          {settings?.smsConfigured ? (
            <p className="admin-message admin-message-success">BulkSMS Nigeria is configured. The daily automatic send runs at 9:00 a.m. WAT.</p>
          ) : (
            <p className="admin-message admin-message-error">
              SMS sending is not configured. Add {settings?.missingConfig?.join(', ')} to the backend environment; secret values stay server-side.
            </p>
          )}
          <label className="admin-checkbox-field">
            <input
              checked={enabled}
              disabled={!settings?.smsConfigured && !enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              type="checkbox"
            />
            <span>Send an automatic birthday SMS each day to active, opted-in members and workers.</span>
          </label>
          <label className="admin-field">
            <span>Birthday SMS message</span>
            <textarea
              maxLength={480}
              onChange={(event) => setMessageTemplate(event.target.value)}
              required
              rows={3}
              value={messageTemplate}
            />
            <small>Include {'{{name}}'} for the recipient’s first name. SMS is sent once per person per year while automation is enabled.</small>
          </label>
          <button className="button button-primary" disabled={busy || loading || Boolean(loadError)} type="submit">
            {busy ? 'Saving…' : 'Save birthday SMS settings'}
          </button>
        </form>
      )}
    </section>
  )
}
