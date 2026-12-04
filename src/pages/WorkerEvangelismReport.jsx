import { useEffect, useState } from 'react'
import { fetchCurrentEvangelismReport, saveCurrentEvangelismReport } from '../services/api.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import '../styles/evangelism-reports.css'

function emptyForm(weekStart) {
  return {
    noActivity: false,
    outreachDate: weekStart,
    location: '',
    peopleContacted: '0',
    firstTimeDecisions: '0',
    followUps: '0',
    notes: '',
  }
}

export default function WorkerEvangelismReport({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['evangelism_reports'])
  const [period, setPeriod] = useState(null)
  const [form, setForm] = useState(emptyForm(''))
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'evangelism-load-error', message: error },
    { key: 'evangelism-saved', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchCurrentEvangelismReport(accessToken, { signal: controller.signal })
      .then((response) => {
        setPeriod(response)
        const report = response.report
        setForm(report ? {
          noActivity: report.no_activity,
          outreachDate: report.outreach_date || response.weekStart,
          location: report.location || '',
          peopleContacted: String(report.people_contacted),
          firstTimeDecisions: String(report.first_time_decisions),
          followUps: String(report.follow_ups),
          notes: report.notes || '',
        } : emptyForm(response.weekStart))
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  function updateField(event) {
    const { name, value, checked, type } = event.target
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }))
  }

  async function submitReport(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await saveCurrentEvangelismReport(form, accessToken)
      setNotice('Your weekly Evangelism report has been submitted.')
      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="admin-feature evangelism-report-page">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">WEEKLY WORKER REPORT</span>
          <h1>Evangelism report</h1>
          <p>All active workers submit one report each week. If there was no outreach, submit a no-activity report.</p>
        </div>
        {period && <span className="admin-feature-count">{period.weekStart} – {period.weekEnd}</span>}
      </header>
      {error && (
        <div className="admin-message admin-message-error" role="alert">
          {error}
          <button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
        </div>
      )}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      {loading ? <p className="dashboard-loading" role="status">Loading your weekly report…</p> : (
        <form className="admin-form-card evangelism-report-form" onSubmit={submitReport}>
          <label className="admin-checkbox-field">
            <input checked={form.noActivity} name="noActivity" onChange={updateField} type="checkbox" />
            <span>I had no Evangelism activity this week.</span>
          </label>
          {!form.noActivity && (
            <div className="admin-form-grid">
              <label className="admin-field">
                <span>Outreach date</span>
                <input
                  max={period?.today}
                  min={period?.weekStart}
                  name="outreachDate"
                  onChange={updateField}
                  required
                  type="date"
                  value={form.outreachDate}
                />
              </label>
              <label className="admin-field">
                <span>Location / area</span>
                <input maxLength={120} minLength={2} name="location" onChange={updateField} required value={form.location} />
              </label>
              <label className="admin-field">
                <span>People contacted</span>
                <input min="0" name="peopleContacted" onChange={updateField} required type="number" value={form.peopleContacted} />
              </label>
              <label className="admin-field">
                <span>First-time decisions</span>
                <input min="0" name="firstTimeDecisions" onChange={updateField} required type="number" value={form.firstTimeDecisions} />
              </label>
              <label className="admin-field">
                <span>Follow-ups needed</span>
                <input min="0" name="followUps" onChange={updateField} required type="number" value={form.followUps} />
              </label>
            </div>
          )}
          <label className="admin-field">
            <span>Notes</span>
            <textarea maxLength={2000} name="notes" onChange={updateField} rows={4} value={form.notes} />
          </label>
          {period?.report && (
            <p className="evangelism-report-status">
              Current report: <strong>{period.report.status.replace('_', ' ')}</strong>
              {period.report.admin_note && <> · Admin note: {period.report.admin_note}</>}
            </p>
          )}
          <button className="button button-primary" disabled={busy} type="submit">
            {busy ? 'Submitting…' : period?.report ? 'Update weekly report' : 'Submit weekly report'}
          </button>
        </form>
      )}
    </section>
  )
}
