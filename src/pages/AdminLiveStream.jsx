import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import SearchableSelect from '../components/SearchableSelect.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import Icon from '../components/Icon.jsx'
import StopStreamDialog from '../components/StopStreamDialog.jsx'
import { useLiveStreamPlayer } from '../components/LiveStreamPlayer.jsx'
import { fetchAdminLiveStream, updateAdminLiveStream } from '../services/api.js'
import '../styles/admin-management.css'

const emptyStream = { title: 'Sunday Service', platform: 'youtube', streamUrl: '', isLive: false }

export default function AdminLiveStream({ accessToken }) {
  const { minimizeStream, isStreamMinimized, restoreStream, stopStream } = useLiveStreamPlayer()
  const realtimeRefresh = useAppDataRefresh(['live_stream_settings'])
  const [stream, setStream] = useState(emptyStream)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [stopConfirmationOpen, setStopConfirmationOpen] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    fetchAdminLiveStream(accessToken, { signal: controller.signal })
      .then((current) => {
        if (current) setStream({ ...emptyStream, ...current })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function saveStream(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = {
      title: form.get('title'),
      platform: form.get('platform'),
      streamUrl: form.get('streamUrl'),
      isLive: form.get('isLive') === 'on',
    }
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const saved = await updateAdminLiveStream(values, accessToken)
      setStream({ ...emptyStream, ...saved })
      setNotice(saved.notificationResult
        ? saved.notificationResult.sent > 0
          ? `Live service is available. A notification was sent to ${saved.notificationResult.sent} device${saved.notificationResult.sent === 1 ? '' : 's'}.`
          : 'Live service is available, but no device notifications were delivered. Check device notification settings and the server Web Push configuration.'
        : saved.isLive
          ? 'Live service details are now available in the app.'
          : 'Live service marked as offline.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function stopLiveService() {
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const stopped = await stopStream()
      if (stopped) setStream({ ...emptyStream, ...stopped })
      setNotice('The live service has been stopped for everyone.')
      setStopConfirmationOpen(false)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">ONLINE SERVICE</span>
          <h1>Live stream</h1>
          <p>Set the current service link for members. YouTube and public Facebook streams can embed; Instagram opens as a link.</p>
        </div>
        <span className={`admin-status-pill ${stream.isLive ? 'admin-status-active' : 'admin-status-draft'}`}>{stream.isLive ? 'Live' : 'Offline'}</span>
        {stream.isLive && <button className="button button-outline" type="button" disabled={busy} onClick={() => { setActionError(''); setStopConfirmationOpen(true) }}>Stop stream</button>}
      </header>

      {loadError && <button className="text-link" onClick={() => setReloadToken((token) => token + 1)} type="button">Retry loading stream settings</button>}
      {loading ? <p className="dashboard-loading" role="status">Loading stream settings…</p> : (
        <form className="admin-form-card" onSubmit={saveStream}>
          <h2>Service stream settings</h2>
          <div className="admin-form-grid">
            <label className="admin-field"><span>Service title</span><input name="title" required minLength={2} maxLength={100} defaultValue={stream.title} /></label>
            <label className="admin-field">
              <span>Streaming platform</span>
              <SearchableSelect
                ariaLabel="Streaming platform"
                name="platform"
                value={stream.platform}
                onChange={(platform) => setStream((current) => ({ ...current, platform }))}
                options={[
                  { value: 'youtube', label: 'YouTube' },
                  { value: 'facebook', label: 'Facebook' },
                  { value: 'instagram', label: 'Instagram' },
                ]}
              />
            </label>
            <label className="admin-field admin-field-wide"><span>Live stream URL</span><input name="streamUrl" type="url" placeholder="https://…" defaultValue={stream.streamUrl || ''} /></label>
            <label className="admin-checkbox-field">
              <input name="isLive" type="checkbox" defaultChecked={stream.isLive} />
              <span>Show this service as live in the member app</span>
            </label>
          </div>
          <p className="admin-muted">Instagram Live does not provide a reliable public iframe embed; members will be sent to Instagram. Facebook embeds require a public video.</p>
          <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save stream settings'}</button>
        </form>
      )}

      {stream.isLive && stream.embedUrl && (
        <div className="admin-form-card">
          <h2>Embed preview</h2>
          {isStreamMinimized(stream) ? (
            <p>Stream continues in the floating player. <button className="text-link" type="button" onClick={restoreStream}>Restore stream</button></p>
          ) : (
            <>
              <div className="admin-stream-frame"><iframe title={`${stream.title} preview`} src={stream.embedUrl} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
              <button className="button button-outline" type="button" onClick={() => minimizeStream(stream, 'Live Stream')}><Icon name="minimize" size={16} /> Minimize player</button>
            </>
          )}
        </div>
      )}
      <StopStreamDialog
        open={stopConfirmationOpen}
        busy={busy}
        error={actionError}
        onCancel={() => { setStopConfirmationOpen(false); setActionError('') }}
        onConfirm={stopLiveService}
      />
    </section>
  )
}
