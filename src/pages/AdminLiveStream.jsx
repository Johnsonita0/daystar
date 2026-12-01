import { useEffect, useState } from 'react'
import { fetchAdminLiveStream, updateAdminLiveStream } from '../services/api.js'
import '../styles/admin-management.css'

const emptyStream = { title: 'Sunday Service', platform: 'youtube', streamUrl: '', isLive: false }

export default function AdminLiveStream({ accessToken }) {
  const [stream, setStream] = useState(emptyStream)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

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
  }, [accessToken])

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
      setNotice(saved.isLive ? 'Live service details are now available in the app.' : 'Live service marked as offline.')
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
      </header>

      {loadError && <p className="admin-message admin-message-error" role="alert">{loadError}</p>}
      {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      {loading ? <p className="dashboard-loading" role="status">Loading stream settings…</p> : (
        <form className="admin-form-card" onSubmit={saveStream}>
          <h2>Service stream settings</h2>
          <div className="admin-form-grid">
            <label className="admin-field"><span>Service title</span><input name="title" required minLength={2} maxLength={100} defaultValue={stream.title} /></label>
            <label className="admin-field">
              <span>Streaming platform</span>
              <select name="platform" defaultValue={stream.platform}>
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
                <option value="instagram">Instagram</option>
              </select>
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
          <div className="admin-stream-frame"><iframe title={`${stream.title} preview`} src={stream.embedUrl} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
        </div>
      )}
    </section>
  )
}
