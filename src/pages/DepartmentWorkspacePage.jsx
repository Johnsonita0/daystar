import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { useLiveStreamPlayer } from '../components/LiveStreamPlayer.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import StopStreamDialog from '../components/StopStreamDialog.jsx'
import {
  createDepartmentOperation,
  deleteDepartmentOperation,
  fetchDepartmentOperations,
  fetchLiveStream,
  fetchMyDepartmentWorkspaces,
  updateDepartmentOperation,
} from '../services/api.js'
import { getDepartmentTips, getDepartmentTipsSource } from '../data/departmentTips.js'
import '../styles/admin-management.css'
import '../styles/evangelism-reports.css'

export default function DepartmentWorkspacePage({ accessToken, onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['departments', 'department_memberships'])
  const [departments, setDepartments] = useState([])
  const [selectedFeature, setSelectedFeature] = useState(null)
  const [tipsFeature, setTipsFeature] = useState(null)
  const [operations, setOperations] = useState([])
  const [operationLoading, setOperationLoading] = useState(false)
  const [operationError, setOperationError] = useState('')
  const [operationNotice, setOperationNotice] = useState('')
  const [operationBusy, setOperationBusy] = useState(false)
  const [operationDraft, setOperationDraft] = useState({
    title: '',
    details: '',
    status: 'planned',
    dueAt: '',
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [stream, setStream] = useState(null)
  const [streamError, setStreamError] = useState('')
  const [stoppingStream, setStoppingStream] = useState(false)
  const [stopConfirmationOpen, setStopConfirmationOpen] = useState(false)
  const { stopStream } = useLiveStreamPlayer()

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchMyDepartmentWorkspaces(accessToken, { signal: controller.signal })
      .then(setDepartments)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  useEffect(() => {
    const controller = new AbortController()
    fetchLiveStream({ signal: controller.signal })
      .then(setStream)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setStreamError(requestError.message)
      })
    return () => controller.abort()
  }, [realtimeRefresh])

  useEffect(() => {
    if (!selectedFeature) {
      setOperations([])
      return undefined
    }
    const controller = new AbortController()
    setOperationLoading(true)
    setOperationError('')
    fetchDepartmentOperations(
      selectedFeature.departmentId,
      selectedFeature.label,
      accessToken,
      { signal: controller.signal },
    )
      .then(setOperations)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setOperationError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setOperationLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, selectedFeature])

  const canStopStream = departments.some((department) =>
    department.position === 'head' && /\b(media|technical)\b/i.test(department.name || ''),
  )

  async function stopDepartmentStream() {
    setStoppingStream(true)
    setStreamError('')
    try {
      await stopStream()
      setStream(null)
      setStopConfirmationOpen(false)
    } catch (requestError) {
      setStreamError(requestError.message)
    } finally {
      setStoppingStream(false)
    }
  }

  async function saveOperation(event) {
      event.preventDefault()
      if (!selectedFeature) return
      setOperationBusy(true)
      setOperationError('')
      setOperationNotice('')
      try {
        const saved = await createDepartmentOperation(selectedFeature.departmentId, {
          menuItem: selectedFeature.label,
          title: operationDraft.title,
          details: operationDraft.details,
          status: operationDraft.status,
          dueAt: operationDraft.dueAt || null,
        }, accessToken)
        setOperations((current) => [saved, ...current])
        setOperationDraft({ title: '', details: '', status: 'planned', dueAt: '' })
        setOperationNotice('Department operation saved.')
      } catch (requestError) {
        setOperationError(requestError.message)
      } finally {
        setOperationBusy(false)
      }
  }

  async function changeOperationStatus(operation, status) {
      setOperationBusy(true)
      setOperationError('')
      setOperationNotice('')
      try {
        const updated = await updateDepartmentOperation(
          selectedFeature.departmentId,
          operation.id,
          { status },
          accessToken,
        )
        setOperations((current) => current.map((item) => item.id === operation.id ? updated : item))
        setOperationNotice('Operation status updated.')
      } catch (requestError) {
        setOperationError(requestError.message)
      } finally {
        setOperationBusy(false)
      }
  }

  async function removeOperation(operation) {
      if (!window.confirm(`Delete "${operation.title}"?`)) return
      setOperationBusy(true)
      setOperationError('')
      setOperationNotice('')
      try {
        await deleteDepartmentOperation(selectedFeature.departmentId, operation.id, accessToken)
        setOperations((current) => current.filter((item) => item.id !== operation.id))
        setOperationNotice('Department operation deleted.')
      } catch (requestError) {
        setOperationError(requestError.message)
      } finally {
        setOperationBusy(false)
  }
  }

  return (
    <section className="admin-feature department-workspace-page">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">YOUR PARISH TEAMS</span>
          <h1>Department workspace</h1>
          <p>Access the operations menu for each department you are affiliated with.</p>
        </div>
        <span className="admin-feature-count">{departments.length} departments</span>
      </header>
      {error && (
        <div className="admin-message admin-message-error" role="alert">
          {error}
          <button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
        </div>
      )}
      {loading && <p className="dashboard-loading" role="status">Loading your department menus…</p>}
      {canStopStream && (
        <section className="admin-form-card" aria-label="Live stream controls">
          <header className="admin-department-heading">
            <div><h2>Live stream</h2><p>{stream?.title || 'No live service is currently available.'}</p></div>
            <span className={`admin-status-pill ${stream ? 'admin-status-active' : 'admin-status-draft'}`}>{stream ? 'Live' : 'Offline'}</span>
          </header>
          {streamError && <p className="admin-message admin-message-error" role="alert">{streamError}</p>}
          {stream && <button className="button button-outline" type="button" disabled={stoppingStream} onClick={() => { setStreamError(''); setStopConfirmationOpen(true) }}>Stop stream</button>}
        </section>
      )}
      {!loading && !error && departments.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title="No department affiliation yet"
          description="An administrator or department Head can add you to a team."
        />
      )}
      <div className="department-workspace-grid">
        {departments.map((department) => (
          <article className="admin-form-card" key={department.id}>
            <header className="admin-department-heading">
              <div><h2>{department.name}</h2><p>{department.description || 'Department operations'}</p></div>
              <span className="admin-feature-count">{department.position === 'assistant' ? 'Assistant pastor' : department.position}</span>
            </header>
            <div className="department-workspace-menu">
              {department.menuItems.map((item) => (
                <div className="department-workspace-menu-row" key={item}>
                  <button
                    className={`department-workspace-menu-item${selectedFeature?.departmentId === department.id && selectedFeature.label === item ? ' is-active' : ''}`}
                    onClick={() => {
                      if (item.toLowerCase().includes('report') && department.name.toLowerCase().includes('evangel')) {
                        onNavigate('Evangelism Report')
                      } else {
                        setSelectedFeature({ departmentId: department.id, departmentName: department.name, label: item })
                      }
                    }}
                    type="button"
                  >
                    {item}
                  </button>
                  <button
                    aria-label={`Tips for ${item}`}
                    className="department-tips-button"
                    onClick={() => setTipsFeature({ departmentName: department.name, label: item })}
                    type="button"
                  >
                    <Icon name="info" size={16} />
                  </button>
                </div>
              ))}
              {department.menuItems.length === 0 && <p className="admin-muted">The department Head can configure this menu.</p>}
            </div>
          </article>
        ))}
      </div>
      {selectedFeature && (
        <section className="admin-form-card department-operation-panel" aria-live="polite">
          <header className="admin-department-heading">
            <div>
              <span className="eyebrow">{selectedFeature.departmentName}</span>
              <h2>{selectedFeature.label}</h2>
              <p>Plan, track, and complete this department operation.</p>
            </div>
            <button
              className="department-tips-button"
              type="button"
              onClick={() => setTipsFeature(selectedFeature)}
              aria-label={`Tips for ${selectedFeature.label}`}
            >
              <Icon name="info" size={17} />
            </button>
          </header>

          <form className="admin-form-grid department-operation-form" onSubmit={saveOperation}>
            <label className="admin-field">
              <span>Operation title</span>
              <input
                required
                maxLength={150}
                value={operationDraft.title}
                onChange={(event) => setOperationDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="e.g. Sunday usher roster"
              />
            </label>
            <label className="admin-field">
              <span>Due date (optional)</span>
              <input
                type="date"
                value={operationDraft.dueAt}
                onChange={(event) => setOperationDraft((current) => ({ ...current, dueAt: event.target.value }))}
              />
            </label>
            <label className="admin-field admin-field-wide">
              <span>Details</span>
              <textarea
                maxLength={2000}
                rows={4}
                value={operationDraft.details}
                onChange={(event) => setOperationDraft((current) => ({ ...current, details: event.target.value }))}
                placeholder="Names, responsibilities, location, follow-up notes..."
              />
            </label>
            <label className="admin-field">
              <span>Status</span>
              <select
                value={operationDraft.status}
                onChange={(event) => setOperationDraft((current) => ({ ...current, status: event.target.value }))}
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </label>
            <button className="button button-primary" disabled={operationBusy} type="submit">
              {operationBusy ? 'Saving…' : 'Save operation'}
            </button>
          </form>

          {operationError && <p className="admin-message admin-message-error" role="alert">{operationError}</p>}
          {operationNotice && <p className="admin-message admin-message-success" role="status">{operationNotice}</p>}
          {operationLoading && <p className="dashboard-loading" role="status">Loading operations…</p>}
          {!operationLoading && operations.length === 0 && (
            <p className="admin-muted">No operations recorded for this menu item yet.</p>
          )}
          <div className="department-operation-list">
            {operations.map((operation) => (
              <article className="department-operation-card" key={operation.id}>
                <div>
                  <strong>{operation.title}</strong>
                  <p>{operation.details || 'No details added.'}</p>
                  <small>
                    {operation.due_at ? `Due ${new Date(operation.due_at).toLocaleDateString()} · ` : ''}
                    {operation.status.replace('_', ' ')}
                  </small>
                </div>
                <div className="department-operation-actions">
                  {operation.status !== 'done' && (
                    <button
                      className="button button-outline"
                      disabled={operationBusy}
                      onClick={() => changeOperationStatus(operation, 'done')}
                      type="button"
                    >
                      Mark done
                    </button>
                  )}
                  {operation.status === 'planned' && (
                    <button
                      className="button button-outline"
                      disabled={operationBusy}
                      onClick={() => changeOperationStatus(operation, 'in_progress')}
                      type="button"
                    >
                      Start
                    </button>
                  )}
                  <button
                    className="admin-remove-button"
                    disabled={operationBusy}
                    onClick={() => removeOperation(operation)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {tipsFeature && (
        <DepartmentTipsModal
          departmentName={tipsFeature.departmentName}
          label={tipsFeature.label}
          onClose={() => setTipsFeature(null)}
        />
      )}
      <StopStreamDialog
        open={stopConfirmationOpen}
        busy={stoppingStream}
        error={streamError}
        onCancel={() => { setStopConfirmationOpen(false); setStreamError('') }}
        onConfirm={stopDepartmentStream}
      />
    </section>
  )
}

function DepartmentTipsModal({ departmentName, label, onClose }) {
  const tips = getDepartmentTips(departmentName, label)
  return (
    <div className="department-tips-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="department-tips-modal" role="dialog" aria-modal="true" aria-labelledby="department-tips-title">
        <header>
          <div>
            <span className="eyebrow">{departmentName}</span>
            <h2 id="department-tips-title">{label} tips</h2>
          </div>
          <button className="department-tips-close" type="button" onClick={onClose} aria-label="Close tips">
            <Icon name="close" size={16} />
          </button>
        </header>
        <p>{tips.purpose}</p>
        <h3>How to do it</h3>
        <ol>
          {tips.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <h3>Digital workflow</h3>
        <p>{tips.digitalUse}</p>
        <a href={getDepartmentTipsSource()} target="_blank" rel="noreferrer">RCCG structure reference</a>
      </section>
    </div>
  )
}
