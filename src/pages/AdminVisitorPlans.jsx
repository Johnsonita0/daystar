import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchAdminVisitorPlans, replyToVisitorPlan, updateVisitorPlanStatus } from '../services/api.js'
import '../styles/admin-management.css'

function visitDate(value) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'full' }).format(new Date(`${value}T00:00:00`))
}

function getWhatsAppLink(plan) {
  const number = plan.phone.replace(/\D/g, '')
  if (number.length < 8 || number.length > 15) return ''
  const message = `Hello ${plan.display_name}, this is RCCG Daystar Parish. We received your visit request for ${visitDate(plan.preferred_visit_date)}. How can we help you prepare for your visit?`
  return `https://wa.me/${number}?${new URLSearchParams({ text: message }).toString()}`
}

export default function AdminVisitorPlans({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['visitor_plans', 'user_profiles'])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [replyingId, setReplyingId] = useState('')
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
    fetchAdminVisitorPlans(accessToken, { signal: controller.signal })
      .then(setPlans)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function sendReply(event, plan) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusyId(plan.id)
    setActionError('')
    setNotice('')
    try {
      await replyToVisitorPlan(plan.id, {
        subject: form.get('subject'),
        message: form.get('message'),
      }, accessToken)
      setNotice(`Email reply sent to ${plan.display_name}.`)
      setReplyingId('')
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  async function archivePlan(plan, status) {
    setBusyId(plan.id)
    setActionError('')
    setNotice('')
    try {
      await updateVisitorPlanStatus(plan.id, status, accessToken)
      setNotice(status === 'archived' ? 'Visit request archived.' : 'Visit request restored to the new queue.')
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">WELCOME TEAM</span>
          <h1>Visit planner</h1>
          <p>Review prospective visitors, contact them through WhatsApp, and send a personal church-branded email reply.</p>
        </div>
        <span className="admin-feature-count">{plans.filter((plan) => plan.status === 'new').length} new</span>
      </header>

      {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      {loadError && <div className="admin-retry-row"><button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry loading visit requests</button></div>}
      {loading && <p className="dashboard-loading" role="status">Loading visit requests…</p>}
      {!loading && !loadError && plans.length === 0 && (
        <IllustratedEmptyState
          icon="events"
          title="No visit requests yet"
          description="New visit planner responses will appear here."
        />
      )}

      <div className="admin-visitor-plan-list">
        {plans.map((plan) => {
          const whatsappLink = getWhatsAppLink(plan)
          return (
            <article className="admin-visitor-plan-card" key={plan.id}>
              <header>
                <div>
                  <h2>{plan.display_name}</h2>
                  <p>{plan.email} <span>·</span> {plan.phone}</p>
                </div>
                <span className={`admin-status-pill admin-status-${plan.status}`}>{plan.status}</span>
              </header>
              <dl>
                <div><dt>Preferred visit</dt><dd>{visitDate(plan.preferred_visit_date)}</dd></div>
                <div><dt>Received</dt><dd>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(plan.created_at))}</dd></div>
              </dl>
              {plan.message && <p className="admin-visitor-message">{plan.message}</p>}
              {plan.reply_message && <details className="admin-visitor-last-reply"><summary>Last email reply</summary><p>{plan.reply_message}</p></details>}
              <div className="admin-visitor-actions">
                {whatsappLink
                  ? <a className="button button-outline" href={whatsappLink} target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a>
                  : <span className="admin-whatsapp-unavailable">No valid WhatsApp number on file.</span>}
                <button className="button button-primary" type="button" onClick={() => setReplyingId(replyingId === plan.id ? '' : plan.id)}>
                  {replyingId === plan.id ? 'Close email reply' : 'Reply by email'}
                </button>
                <button
                  className="admin-remove-button"
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => archivePlan(plan, plan.status === 'archived' ? 'new' : 'archived')}
                >
                  {plan.status === 'archived' ? 'Restore' : 'Archive'}
                </button>
              </div>
              {replyingId === plan.id && (
                <form className="admin-visitor-reply" onSubmit={(event) => sendReply(event, plan)}>
                  <label className="admin-field">
                    <span>Email subject</span>
                    <input name="subject" required maxLength={150} defaultValue={`Re: Your Daystar visit on ${visitDate(plan.preferred_visit_date)}`} />
                  </label>
                  <label className="admin-field">
                    <span>Personal message</span>
                    <textarea
                      name="message"
                      rows={5}
                      required
                      maxLength={4000}
                      defaultValue={`Hello ${plan.display_name},\n\nThank you for planning a visit to RCCG Daystar Parish. We look forward to welcoming you.\n\nWith love,\nRCCG Daystar Parish`}
                    />
                  </label>
                  <p className="admin-muted">The church-branded email is sent only after you submit. No automatic confirmation is sent to visitors.</p>
                  <button className="button button-primary" type="submit" disabled={busyId === plan.id}>
                    {busyId === plan.id ? 'Sending email…' : 'Send church email'}
                  </button>
                </form>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}
