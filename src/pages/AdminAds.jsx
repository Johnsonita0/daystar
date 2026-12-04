import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import { createAdminAd, fetchAdminAds, updateAdminAdStatus } from '../services/api.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/admin-management.css'

export default function AdminAds({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['parish_ads'])
  const [ads, setAds] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchAdminAds(accessToken, { signal: controller.signal })
      .then(setAds)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function createAd(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await createAdminAd({
        title: form.get('title'),
        category: form.get('category'),
        description: form.get('description'),
        targetUrl: form.get('targetUrl'),
      }, accessToken)
      formElement.reset()
      setNotice('Advert published on the Daystar Ads Board.')
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function changeStatus(ad, status) {
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await updateAdminAdStatus(ad.id, status, accessToken)
      setNotice(status === 'active' ? 'Advert restored to the Ads Board.' : 'Advert archived.')
      setReloadToken((value) => value + 1)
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
          <span className="eyebrow">DAYSTAR ADS BOARD</span>
          <h1>Business ads</h1>
          <p>Create parish-approved ads and manage member-submitted business adverts below.</p>
        </div>
      </header>

      <form className="admin-form-card" onSubmit={createAd}>
        <h2>Create an advert</h2>
        <div className="admin-form-grid">
          <label className="admin-field"><span>Business or advert title</span><input name="title" required minLength={2} maxLength={100} /></label>
          <label className="admin-field"><span>Category</span><input name="category" required minLength={2} maxLength={60} placeholder="Business, event, service…" /></label>
          <label className="admin-field admin-field-wide"><span>Description</span><textarea name="description" required minLength={2} maxLength={500} rows={3} /></label>
          <label className="admin-field admin-field-wide"><span>Website or contact link (optional)</span><input name="targetUrl" type="url" placeholder="https://…" /></label>
        </div>
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Publishing…' : 'Publish advert'}</button>
      </form>

      {loadError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading adverts</button>}
      {loading ? <p className="dashboard-loading" role="status">Loading adverts…</p> : null}

      <section className="admin-form-card">
        <header className="admin-department-heading"><div><h2>Admin-created adverts</h2><p>Active ads appear in the existing Ads Board.</p></div></header>
        <div className="admin-post-list">
          {ads.map((ad) => (
            <article className="admin-post-card" key={ad.id}>
              <div><span className={`admin-status-pill admin-status-${ad.status}`}>{ad.status}</span><h3>{ad.title}</h3><small>{ad.category}</small><p>{ad.description}</p></div>
              <button className="button button-outline" disabled={busy} onClick={() => changeStatus(ad, ad.status === 'active' ? 'archived' : 'active')} type="button">
                {ad.status === 'active' ? 'Archive' : 'Restore'}
              </button>
            </article>
          ))}
          {!loading && !loadError && ads.length === 0 && (
            <IllustratedEmptyState
              icon="business"
              title="No admin-created adverts yet"
              description="Create an advert to feature it on the existing Ads Board."
            />
          )}
        </div>
      </section>
    </section>
  )
}
