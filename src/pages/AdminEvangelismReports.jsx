import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  fetchAdminEvangelismReports,
  reviewAdminEvangelismReport,
  sendWorkerReportSms,
} from '../services/api.js'
import '../styles/evangelism-reports.css'

function currentLagosWeekStart() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  const date = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)))
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

function mondayOf(value) {
  if (!value) return currentLagosWeekStart()
  const date = new Date(`${value}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

function whatsappLink(phone, name) {
  const number = typeof phone === 'string' ? phone.replace(/\D/g, '') : ''
  if (number.length < 8 || number.length > 15) return ''
  const message = `Hello ${name}, this is Daystar Parish administration. I’m following up about your weekly Evangelism report.`
  return `https://wa.me/${number}?${new URLSearchParams({ text: message }).toString()}`
}

function callLink(phone) {
  const number = typeof phone === 'string' ? phone.trim().replace(/[^\d+*#,;]/g, '') : ''
  return number.replace(/\D/g, '').length >= 8 ? `tel:${number}` : ''
}

function csvCell(value) {
  let text = String(value ?? '')
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function AdminEvangelismReports({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['evangelism_reports', 'user_profiles'])
  const [weekStart, setWeekStart] = useState(currentLagosWeekStart)
  const [reportSet, setReportSet] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [smsTarget, setSmsTarget] = useState('')
  const [smsMessage, setSmsMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'evangelism-admin-error', message: error },
    { key: 'evangelism-admin-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchAdminEvangelismReports(weekStart, accessToken, { signal: controller.signal })
      .then((response) => {
        setReportSet(response)
        setDrafts(Object.fromEntries(response.reports
          .filter(({ report }) => report)
          .map(({ report }) => [report.id, {
            status: report.status,
            adminNote: report.admin_note || '',
          }])))
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, weekStart, reloadToken])

  async function saveReview(event, report) {
    event.preventDefault()
    setBusyId(report.id)
    setError('')
    setNotice('')
    try {
      await reviewAdminEvangelismReport(report.id, drafts[report.id], accessToken)
      setNotice(`Report from ${report.profile?.display_name || 'worker'} updated.`)
      setReloadToken((token) => token + 1)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  async function sendSms(event, worker) {
    event.preventDefault()
    setBusyId(worker.id)
    setError('')
    setNotice('')
    try {
      await sendWorkerReportSms(worker.id, smsMessage, accessToken)
      setNotice(`Termii accepted the SMS for ${worker.display_name}.`)
      setSmsTarget('')
      setSmsMessage('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusyId('')
    }
  }

  function exportRows() {
    const rows = reportSet?.reports || []
    return [
      ['Worker', 'Worker ID', 'Week start', 'Report status', 'No activity', 'Outreach date', 'Location', 'People contacted', 'First-time decisions', 'Follow-ups', 'Worker notes', 'Admin note'],
      ...rows.map(({ worker, report }) => [
        worker.display_name,
        worker.worker_id,
        reportSet.weekStart,
        report?.status || 'missing',
        report?.no_activity ? 'Yes' : 'No',
        report?.outreach_date,
        report?.location,
        report?.people_contacted ?? '',
        report?.first_time_decisions ?? '',
        report?.follow_ups ?? '',
        report?.notes,
        report?.admin_note,
      ]),
    ]
  }

  function exportCsv() {
    if (!reportSet) return
    downloadCsv(`daystar-evangelism-reports-${reportSet.weekStart}.csv`, exportRows())
  }

  async function exportPdf() {
    if (!reportSet) return
    setError('')
    try {
      const { jsPDF } = await import('jspdf')
      const document = new jsPDF({ unit: 'pt', format: 'a4' })
      const margin = 42
      const pageWidth = document.internal.pageSize.getWidth()
      let y = 52
      document.setFontSize(17)
      document.text('Daystar Parish — Evangelism Reports', margin, y)
      y += 22
      document.setFontSize(10)
      document.text(`Week beginning ${reportSet.weekStart} · ${reportSet.missingCount} reports missing`, margin, y)
      y += 22
      for (const { worker, report } of reportSet.reports) {
        const status = report?.status?.replace('_', ' ') || 'missing report'
        const lines = [
          `${worker.display_name} (${worker.worker_id || 'no worker ID'}) — ${status}`,
          report?.no_activity
            ? 'No Evangelism activity reported.'
            : report
              ? `${report.outreach_date} · ${report.location} · contacted ${report.people_contacted} · decisions ${report.first_time_decisions} · follow-ups ${report.follow_ups}`
              : 'No report submitted this week.',
          ...(report?.notes ? document.splitTextToSize(`Worker notes: ${report.notes}`, pageWidth - margin * 2) : []),
          ...(report?.admin_note ? document.splitTextToSize(`Admin note: ${report.admin_note}`, pageWidth - margin * 2) : []),
        ]
        const wrapped = lines.flatMap((line) => (
          Array.isArray(line) ? line : document.splitTextToSize(line, pageWidth - margin * 2)
        ))
        if (y + wrapped.length * 13 + 13 > document.internal.pageSize.getHeight() - margin) {
          document.addPage()
          y = 52
        }
        document.text(wrapped, margin, y)
        y += wrapped.length * 13 + 13
      }
      document.save(`daystar-evangelism-reports-${reportSet.weekStart}.pdf`)
    } catch (exportError) {
      setError(`PDF export failed: ${exportError.message}`)
    }
  }

  return (
    <section className="admin-feature evangelism-admin-page">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">WORKER ACCOUNTABILITY</span>
          <h1>Evangelism reports</h1>
          <p>Review weekly worker reports, follow up, and export a parish record.</p>
        </div>
        <span className="admin-feature-count">{reportSet?.missingCount ?? 0} missing</span>
      </header>
      {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      <div className="evangelism-admin-toolbar">
        <label className="admin-field">
          <span>Week beginning Monday</span>
          <input
            max={currentLagosWeekStart()}
            onChange={(event) => setWeekStart(mondayOf(event.target.value))}
            type="date"
            value={weekStart}
          />
        </label>
        <div className="evangelism-export-actions">
          <button className="button button-outline" disabled={!reportSet} onClick={exportCsv} type="button">Export CSV</button>
          <button className="button button-outline" disabled={!reportSet} onClick={exportPdf} type="button">Export PDF</button>
        </div>
      </div>
      {loading ? <p className="dashboard-loading" role="status">Loading weekly worker reports…</p> : (
        <div className="evangelism-report-list">
          {(reportSet?.reports || []).map(({ worker, report }) => {
            const whatsapp = whatsappLink(worker.phone, worker.display_name)
            const call = callLink(worker.phone)
            return (
              <article className="admin-form-card evangelism-report-card" key={worker.id}>
                <header className="admin-department-heading">
                  <div>
                    <h2>{worker.display_name}</h2>
                    <p>{worker.worker_id || worker.email || worker.phone || 'Worker contact not on file'}</p>
                  </div>
                  <span className={`admin-feature-count evangelism-status-${report?.status || 'missing'}`}>
                    {report?.status?.replace('_', ' ') || 'Missing'}
                  </span>
                </header>
                {report ? (
                  <>
                    {report.no_activity ? (
                      <p className="admin-muted">No Evangelism activity reported this week.</p>
                    ) : (
                      <dl className="evangelism-report-details">
                        <div><dt>Outreach</dt><dd>{report.outreach_date} · {report.location}</dd></div>
                        <div><dt>People contacted</dt><dd>{report.people_contacted}</dd></div>
                        <div><dt>First-time decisions</dt><dd>{report.first_time_decisions}</dd></div>
                        <div><dt>Follow-ups</dt><dd>{report.follow_ups}</dd></div>
                      </dl>
                    )}
                    {report.notes && <p className="evangelism-report-notes"><strong>Worker notes:</strong> {report.notes}</p>}
                    <form className="evangelism-review-form" onSubmit={(event) => saveReview(event, report)}>
                      <label className="admin-field">
                        <span>Review status</span>
                        <select
                          onChange={(event) => setDrafts((current) => ({
                            ...current,
                            [report.id]: { ...current[report.id], status: event.target.value },
                          }))}
                          value={drafts[report.id]?.status || report.status}
                        >
                          <option value="submitted">Submitted</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="follow_up">Follow-up required</option>
                        </select>
                      </label>
                      <label className="admin-field">
                        <span>Admin note</span>
                        <textarea
                          maxLength={1000}
                          onChange={(event) => setDrafts((current) => ({
                            ...current,
                            [report.id]: { ...current[report.id], adminNote: event.target.value },
                          }))}
                          rows={2}
                          value={drafts[report.id]?.adminNote ?? report.admin_note ?? ''}
                        />
                      </label>
                      <button className="button button-primary" disabled={busyId === report.id} type="submit">
                        {busyId === report.id ? 'Saving…' : 'Save review'}
                      </button>
                    </form>
                  </>
                ) : (
                  <p className="admin-message admin-message-error">No report has been submitted for this week.</p>
                )}
                <div className="evangelism-contact-actions">
                  {whatsapp
                    ? <a className="button button-whatsapp" href={whatsapp} rel="noopener noreferrer" target="_blank">WhatsApp</a>
                    : <button className="button button-whatsapp" disabled type="button">WhatsApp unavailable</button>}
                  {call
                    ? <a className="button button-outline" href={call}>Call</a>
                    : <button className="button button-outline" disabled type="button">Call unavailable</button>}
                  {worker.phone && (
                    <button className="button button-outline" onClick={() => {
                      setSmsTarget(smsTarget === worker.id ? '' : worker.id)
                      setSmsMessage('')
                    }} type="button">SMS</button>
                  )}
                </div>
                {smsTarget === worker.id && (
                  <form className="evangelism-sms-form" onSubmit={(event) => sendSms(event, worker)}>
                    <label className="admin-field">
                      <span>SMS to {worker.display_name}</span>
                      <textarea maxLength={480} onChange={(event) => setSmsMessage(event.target.value)} required rows={2} value={smsMessage} />
                    </label>
                    <button className="button button-primary" disabled={busyId === worker.id} type="submit">
                      {busyId === worker.id ? 'Sending…' : 'Send SMS'}
                    </button>
                    <small>SMS requires the worker’s opt-in and an active Termii configuration.</small>
                  </form>
                )}
              </article>
            )
          })}
          {reportSet?.reports.length === 0 && <p className="admin-muted">No active workers were found.</p>}
        </div>
      )}
    </section>
  )
}
