import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import {
  createPrayerRequest,
  deletePrayerRequest,
  editPrayerRequest,
  fetchPrayerRequests,
  updatePrayerRequest,
} from '../services/api.js'
import { isAdminRole } from '../utils/roles.js'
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
  const [editingId, setEditingId] = useState('')
  const [editText, setEditText] = useState('')
  const [editAnonymous, setEditAnonymous] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [canManage, setCanManage] = useState(isAdminRole(user.role))

  async function loadRequests(controller) {
    setLoading(true)
    setError('')
    try {
      const loaded = await fetchPrayerRequests(accessToken, { signal: controller?.signal })
      setRequests(Array.isArray(loaded) ? loaded : loaded.requests || [])
      if (!Array.isArray(loaded)) setCanManage(Boolean(loaded.canManage))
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

  function startEdit(request) {
    setEditingId(request.id)
    setEditText(request.request)
    setEditAnonymous(Boolean(request.isAnonymous))
  }

  async function saveEdit(request) {
    setBusyId(request.id)
    setError('')
    setNotice('')
    try {
      const saved = await editPrayerRequest(request.id, editText, editAnonymous, accessToken)
      setRequests((current) => current.map((item) => item.id === saved.id
        ? { ...item, ...saved, profile: item.profile }
        : item))
      setEditingId('')
      setNotice('Your prayer request was updated.')
      await loadRequests()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function removeRequest(request) {
    setBusyId(request.id)
    setError('')
    setNotice('')
    try {
      await deletePrayerRequest(request.id, accessToken)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setEditingId('')
      setDeleteTarget(null)
      setNotice('The prayer request was deleted.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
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
            {editingId === request.id ? (
              <div className="admin-form-card" style={{ margin: '12px 0 0', padding: 12 }}>
                <label className="admin-field">
                  <span>Edit prayer request</span>
                  <textarea
                    rows="4"
                    maxLength="2000"
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                  />
                </label>
                <label className="admin-field admin-checkbox-field">
                  <input
                    type="checkbox"
                    checked={editAnonymous}
                    onChange={(event) => setEditAnonymous(event.target.checked)}
                  />
                  <span>Submit anonymously</span>
                </label>
              </div>
            ) : (
              <p className="admin-muted" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{request.request}</p>
            )}
            {(canManage || request.profileId === user.id) && (
              <div className="admin-application-actions">
                {editingId === request.id ? (
                  <>
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={Boolean(busyId) || editText.trim().length < 3}
                      onClick={() => saveEdit(request)}
                    >
                      {busyId === request.id ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => setEditingId('')}
                    >
                      Cancel
                    </button>
                  </>
                ) : request.profileId === user.id && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => startEdit(request)}
                  >
                    Edit
                  </button>
                )}
                {canManage && request.status !== 'prayed' && (
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStatus(request, 'prayed')}
                  >
                    {busyId === request.id ? 'Saving…' : 'Mark as prayed'}
                  </button>
                )}
                {canManage && request.status !== 'closed' && (
                  <button
                    className="button button-outline"
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => changeStatus(request, 'closed')}
                  >
                    Close
                  </button>
                )}
                <button
                  className="button button-outline prayer-request-delete"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => setDeleteTarget(request)}
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {deleteTarget && (
        <div
          className="birthday-sms-confirm-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busyId) setDeleteTarget(null)
          }}
        >
          <section className="birthday-sms-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-prayer-title">
            <header className="birthday-sms-confirm-header">
              <span className="eyebrow">PRAYER REQUEST</span>
              <h2 id="delete-prayer-title">Delete this request?</h2>
            </header>
            <div className="birthday-sms-confirm-body">
              <p>This prayer request will be permanently removed.</p>
              <div className="birthday-sms-confirm-actions">
                <button
                  className="button button-outline"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => setDeleteTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className="button prayer-request-confirm-delete"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => removeRequest(deleteTarget)}
                >
                  {busyId === deleteTarget.id ? 'Deleting…' : 'Delete request'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
