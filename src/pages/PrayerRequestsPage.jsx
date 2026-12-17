import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import {
  createPrayerRequest,
  fetchPrayerRequests,
  updatePrayerRequest,
} from '../services/api.js'
import '../styles/admin-management.css'

function formatRequestDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function PrayerRequestsPage({ accessToken, user }) {
  const [requests, setRequests] = useState([])
  const [requestText, setRequestText] = useState('')
  const [isAnonymous, setIsAnonymous] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [busyId, setBusyId] = useState('')
  const canManage = user.role === 'admin' || user.role === 'worker'

  async function loadRequests(controller) {
    setLoading(true)
    setError('')
    try {
      setRequests(await fetchPrayerRequests(accessToken, { signal: controller?.signal }))
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message)
    } finally {
      if (!controller?.signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    loadRequests(controller)
    return () => controller.abort()
  }, [accessToken])

  async function submitRequest(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await createPrayerRequest(requestText, isAnonymous, accessToken)
      setRequestText('')
      setIsAnonymous(false)
      setNotice('Your prayer request has been submitted.')
      await loadRequests()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function changeStatus(request, status) {
    setBusyId(request.id)
    setError('')
    setNotice('')
    try {
      const saved = await updatePrayerRequest(request.id, status, '', accessToken)
      setRequests((current) => current.map((item) => item.id === saved.id ? saved : item))
      setNotice(status === 'prayed' ? 'The request has been marked as prayed.' : 'The request status was updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PRAYER MINISTRY</span>
          <h1>Prayer requests</h1>
          <p>{canManage ? 'Review and follow up with the parish prayer list.' : 'Share a request with the Daystar prayer team.'}</p>
        </div>
        <span className="admin-feature-count">{requests.length} requests</span>
      </header>

      {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}

      <form className="admin-form-card" onSubmit={submitRequest}>
        <h2>Add a prayer request</h2>
        <label className="admin-field">
          <span>What would you like the prayer team to pray about?</span>
          <textarea
            rows="5"
            maxLength="2000"
            value={requestText}
            onChange={(event) => setRequestText(event.target.value)}
            required
            placeholder="Write your prayer request"
          />
        </label>
        <label className="admin-field admin-checkbox-field">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(event) => setIsAnonymous(event.target.checked)}
          />
          <span>Submit anonymously</span>
        </label>
        <button className="button button-primary" type="submit" disabled={submitting || requestText.trim().length < 3}>
          {submitting ? 'Submitting…' : 'Submit prayer request'}
        </button>
      </form>

      {loading && <p className="dashboard-loading" role="status">Loading prayer requests…</p>}
      {!loading && requests.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title="No prayer requests"
          description="Submitted prayer requests will appear here."
        />
      )}
      <div className="admin-department-list">
        {requests.map((request) => (
          <article className="admin-form-card" key={request.id}>
            <header className="admin-department-heading">
              <div>
                <h2>{request.isAnonymous ? 'Anonymous request' : request.profile?.display_name || 'Member request'}</h2>
                <p>{formatRequestDate(request.createdAt)}</p>
              </div>
              <span className={`admin-status-pill ${request.status === 'prayed' ? 'admin-status-active' : 'admin-status-draft'}`}>
                {request.status}
              </span>
            </header>
            <p className="admin-muted" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{request.request}</p>
            {canManage && (
              <div className="admin-application-actions">
                {request.status !== 'prayed' && (
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStatus(request, 'prayed')}
                  >
                    {busyId === request.id ? 'Saving…' : 'Mark as prayed'}
                  </button>
                )}
                {request.status !== 'closed' && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStatus(request, 'closed')}
                  >
                    Close
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
