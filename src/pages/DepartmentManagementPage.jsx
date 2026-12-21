import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  fetchManagedDepartments,
  removeManagedDepartmentMember,
  reviewDepartmentAffiliation,
  updateManagedDepartmentMember,
} from '../services/api.js'
import { getDepartmentPositionLabel, getDepartmentPositionOptions } from '../utils/departmentRoles.js'
import '../styles/admin-management.css'
import '../styles/evangelism-reports.css'

function formatRequestDate(value) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export default function DepartmentManagementPage({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh([
    'departments',
    'department_memberships',
    'department_affiliation_requests',
    'user_profiles',
  ])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyKey, setBusyKey] = useState('')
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
    fetchManagedDepartments(accessToken, { signal: controller.signal })
      .then(setDepartments)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function reviewRequest(department, affiliation, decision) {
    const key = `request:${affiliation.id}`
    setBusyKey(key)
    setActionError('')
    setNotice('')
    try {
      await reviewDepartmentAffiliation(department.id, affiliation.id, decision, accessToken)
      setNotice(decision === 'approved'
        ? `${affiliation.profile.display_name} has been added to ${department.name}.`
        : `The request to join ${department.name} was declined.`)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyKey('')
    }
  }

  async function setMemberPosition(department, member, position) {
    const nextPosition = member.position === position ? 'member' : position
    const key = `member:${member.profile.id}`
    setBusyKey(key)
    setActionError('')
    setNotice('')
    try {
      await updateManagedDepartmentMember(department.id, member.profile.id, nextPosition, accessToken)
      setNotice(`${member.profile.display_name} is now ${getDepartmentPositionLabel(nextPosition)} of ${department.name}.`)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyKey('')
    }
  }

  async function removeMember(department, member) {
    if (!window.confirm(`Remove ${member.profile.display_name} from ${department.name}?`)) return
    const key = `member:${member.profile.id}`
    setBusyKey(key)
    setActionError('')
    setNotice('')
    try {
      await removeManagedDepartmentMember(department.id, member.profile.id, accessToken)
      setNotice(`${member.profile.display_name} was removed from ${department.name}.`)
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyKey('')
    }
  }

  return (
    <section className="admin-feature department-head-workspace">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">DEPARTMENT LEADERSHIP</span>
          <h1>Department management</h1>
          <p>Review worker affiliation requests and manage members, Assistant pastors, and executives in departments you lead. Administrators manage Head appointments.</p>
        </div>
        <span className="admin-feature-count">{departments.length} departments led</span>
      </header>

      {loadError && (
        <div className="admin-message admin-message-error" role="alert">
          {loadError}
          <button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry</button>
        </div>
      )}
      {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      {loading && <p className="dashboard-loading" role="status">Loading your department workspace…</p>}
      {!loading && !loadError && departments.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title="No department Head access"
          description="An administrator can appoint you as Head of a department from the Departments workspace."
        />
      )}

      <div className="admin-department-list">
        {departments.map((department) => (
          <article className="admin-form-card" key={department.id}>
            <header className="admin-department-heading">
              <div><h2>{department.name}</h2><p>{department.description || 'Department team'}</p></div>
              <span className="admin-feature-count">{department.members.length} members</span>
            </header>

            <section className="department-operations-menu" aria-label={`${department.name} operations menu`}>
              <h3>Department operations menu</h3>
              <div>
                {(department.menuItems || []).map((item) => (
                  <span className="department-operation-chip" key={item}>{item}</span>
                ))}
                {!department.menuItems?.length && <p className="admin-muted">An administrator can configure this menu in Departments.</p>}
              </div>
            </section>

            <section className="hod-affiliation-queue" aria-label={`${department.name} affiliation requests`}>
              <h3>Worker affiliation requests <span>{department.requests.length}</span></h3>
              {department.requests.length ? department.requests.map((request) => (
                <article className="hod-affiliation-request" key={request.id}>
                  <div>
                    <strong>{request.profile?.display_name || 'Worker'}</strong>
                    <small>{request.profile?.email || request.profile?.phone || 'No contact on file'} · Requested {formatRequestDate(request.createdAt)}</small>
                  </div>
                  <div className="admin-application-actions">
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => reviewRequest(department, request, 'approved')}
                    >
                      {busyKey === `request:${request.id}` ? 'Saving…' : 'Accept'}
                    </button>
                    <button
                      className="button button-outline"
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => reviewRequest(department, request, 'rejected')}
                    >
                      Decline
                    </button>
                  </div>
                </article>
              )) : <p className="admin-muted">No pending affiliation requests.</p>}
            </section>

            <section className="hod-roster" aria-label={`${department.name} member roster`}>
              <h3>Department roster</h3>
              {department.members.map((member) => (
                <article className="hod-roster-member" key={member.id}>
                  <div>
                    <strong>{member.profile?.display_name || 'Member'}</strong>
                    <small>{getDepartmentPositionLabel(member.position)} · {member.profile?.role || 'member'}</small>
                  </div>
                  {['head', 'senior_pastor'].includes(member.position) ? (
                    <span className="admin-feature-count">{getDepartmentPositionLabel(member.position)}</span>
                  ) : (
                    <div className="hod-roster-actions">
                      <label className="admin-field">
                        <span>Department role</span>
                        <select
                          value={member.position}
                          disabled={Boolean(busyKey)}
                          onChange={(event) => setMemberPosition(department, member, event.target.value)}
                        >
                          {getDepartmentPositionOptions(department, member.profile?.role)
                            .filter(({ value }) => !['head', 'senior_pastor'].includes(value))
                            .map(({ value, label }) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                      </label>
                      <button
                        className="admin-remove-button"
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() => removeMember(department, member)}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </article>
              ))}
              {department.members.length === 0 && <p className="admin-muted">No members are currently assigned.</p>}
            </section>
          </article>
        ))}
      </div>
    </section>
  )
}
