import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { getDepartmentPositionOptions, getDepartmentPositionLabel, isPastoralTeamDepartment } from '../utils/departmentRoles.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  assignDepartmentMember,
  createAdminDepartment,
  fetchAdminDepartments,
  fetchAdminMembers,
  removeDepartmentMember,
  updateAdminDepartment,
} from '../services/api.js'
import '../styles/admin-management.css'
import '../styles/evangelism-reports.css'

export default function AdminDepartments({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['departments', 'department_memberships', 'user_profiles'])
  const [departments, setDepartments] = useState([])
  const [members, setMembers] = useState([])
  const [memberSearch, setMemberSearch] = useState('')
  const [selectedMember, setSelectedMember] = useState('')
  const [position, setPosition] = useState('member')
  const [menuDrafts, setMenuDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('')
  const [activeControl, setActiveControl] = useState('')
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    Promise.all([
      fetchAdminDepartments(accessToken, { signal: controller.signal }),
      fetchAdminMembers({ limit: 100, accessToken, signal: controller.signal }),
    ])
      .then(([departmentRows, memberRows]) => {
        setDepartments(departmentRows)
        setMenuDrafts(Object.fromEntries(departmentRows.map((department) => [
          department.id,
          (department.menuItems || []).join('\n'),
        ])))
        setMembers(memberRows)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function createDepartment(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const created = await createAdminDepartment({
        name: form.get('name'),
        description: form.get('description'),
      }, accessToken)
      formElement.reset()
      const department = {
        id: created.id,
        name: created.name,
        description: created.description || '',
        menuItems: created.menuItems || created.menu_items || [],
        members: [],
      }
      setDepartments((current) => [...current, department].sort((first, second) => first.name.localeCompare(second.name)))
      setMenuDrafts((drafts) => ({ ...drafts, [department.id]: department.menuItems.join('\n') }))
      setNotice('Department created.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function addMember(event, departmentId) {
    event.preventDefault()
    if (!selectedMember) {
      setActionError('Choose a member before assigning a department position.')
      return
    }
    setBusy(true)
    setActionError('')
    setNotice('')
    const previousDepartments = departments
    const selected = members.find((member) => member.id === selectedMember)
    if (!selected) {
      setBusy(false)
      setActionError('That member is no longer available. Search the directory and choose an active member.')
      return
    }
    const optimisticMembership = {
      id: `optimistic-${departmentId}-${selected.id}`,
      position,
      profile: {
        id: selected.id,
        display_name: selected.displayName,
        email: selected.email,
        phone: selected.phone,
        role: selected.role,
      },
    }
    setDepartments((current) => current.map((department) => {
      if (department.id !== departmentId) return department
      const memberships = department.members
        .filter((membership) => membership.profile?.id !== selected.id)
        .map((membership) => (
          ['head', 'senior_pastor'].includes(position) && membership.position === position
            ? { ...membership, position: 'member' }
            : membership
        ))
      return { ...department, members: [...memberships, optimisticMembership] }
    }))
    try {
      const saved = await assignDepartmentMember(departmentId, selectedMember, position, accessToken)
      setDepartments((current) => current.map((department) => (
        department.id !== departmentId
          ? department
          : {
            ...department,
            members: department.members.map((membership) => (
              membership.id === optimisticMembership.id
                ? { ...membership, id: saved.id, position: saved.position }
                : membership
            )),
          }
      )))
      setNotice(position === 'head' || position === 'senior_pastor'
        ? `${isPastoralTeamDepartment(selectedDepartment) ? 'Senior Pastor' : 'Head of department'} appointed.`
        : 'Department position saved.')
    } catch (error) {
      setDepartments(previousDepartments)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveDepartment(event, department) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const menuItems = String(form.get('menuItems') || '')
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean)
    const previousDepartments = departments
    const updatedDepartment = {
      ...department,
      name: String(form.get('name')).trim(),
      description: String(form.get('description') || '').trim(),
      menuItems,
    }
    setDepartments((current) => current.map((item) => (
      item.id === department.id ? updatedDepartment : item
    )).sort((first, second) => first.name.localeCompare(second.name)))
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await updateAdminDepartment(department.id, {
        name: form.get('name'),
        description: form.get('description'),
        menuItems,
      }, accessToken)
      setNotice(`${department.name} settings saved.`)
    } catch (error) {
      setDepartments(previousDepartments)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeMember(departmentId, profileId) {
    const previousDepartments = departments
    setDepartments((current) => current.map((department) => (
      department.id === departmentId
        ? {
          ...department,
          members: department.members.filter((membership) => membership.profile.id !== profileId),
        }
        : department
    )))
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await removeDepartmentMember(departmentId, profileId, accessToken)
      setNotice('Member removed from the department.')
    } catch (error) {
      setDepartments(previousDepartments)
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function searchMembers(event) {
    event.preventDefault()
    setActionError('')
    try {
      setMembers(await fetchAdminMembers({ search: memberSearch, limit: 100, accessToken }))
    } catch (error) {
      setActionError(error.message)
    }
  }

  const selectedDepartment = departments.find((department) => department.id === selectedDepartmentId) || null
  const selectedMemberProfile = members.find((member) => member.id === selectedMember)
  const controlTitle = {
    settings: 'Department settings',
    assign: 'Assign member',
    roster: 'Department roster',
  }[activeControl]

  useEffect(() => {
    if (!activeControl) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) setActiveControl('')
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeControl, busy])

  return (
    <section className="admin-feature">
      {selectedDepartment ? (
        <>
          <header className="admin-feature-header admin-department-detail-header">
            <button className="admin-department-back" type="button" onClick={() => { setSelectedDepartmentId(''); setActiveControl('') }}>
              <span aria-hidden="true">←</span> Back to departments
            </button>
            <div>
              <span className="eyebrow">DEPARTMENT WORKSPACE</span>
              <h1>{selectedDepartment.name}</h1>
              <p>{selectedDepartment.description || 'Department team and operations'}</p>
            </div>
            <span className="admin-feature-count">{selectedDepartment.members.length} members</span>
          </header>

          {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
          {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}

          <div className="admin-department-controls" aria-label={`${selectedDepartment.name} controls`}>
            <button type="button" className="admin-department-control" onClick={() => setActiveControl('settings')}>
              <span className="admin-department-control-icon" aria-hidden="true">⚙</span>
              <span><strong>Department settings</strong><small>Edit name, description and operations menu</small></span>
              <span aria-hidden="true">›</span>
            </button>
            <button type="button" className="admin-department-control" onClick={() => setActiveControl('assign')}>
              <span className="admin-department-control-icon" aria-hidden="true">＋</span>
              <span><strong>Assign member</strong><small>Add a member, executive or department head</small></span>
              <span aria-hidden="true">›</span>
            </button>
            <button type="button" className="admin-department-control" onClick={() => setActiveControl('roster')}>
              <span className="admin-department-control-icon" aria-hidden="true">◎</span>
              <span><strong>Department roster</strong><small>View and remove assigned members</small></span>
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <header className="admin-feature-header">
            <div>
              <span className="eyebrow">PARISH ORGANIZATION</span>
              <h1>Departments</h1>
              <p>Create departments, appoint Heads of Department, and manage each team.</p>
            </div>
            <span className="admin-feature-count">{departments.length} departments</span>
          </header>

          <form className="admin-form-card admin-department-create" onSubmit={createDepartment}>
            <h2>Create a department</h2>
            <div className="admin-form-grid">
              <label className="admin-field"><span>Department name</span><input name="name" required minLength={2} maxLength={80} placeholder="e.g. Hospitality" /></label>
              <label className="admin-field"><span>Description</span><input name="description" maxLength={500} placeholder="What this department does" /></label>
            </div>
            <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Create department'}</button>
          </form>

          {loadError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading departments</button>}
          {loading ? <p className="dashboard-loading" role="status">Loading departments…</p> : null}
          {!loading && !loadError && departments.length === 0 && (
            <IllustratedEmptyState icon="community" title="No departments yet" description="Create a department, then open it to manage its team." />
          )}

          <div className="admin-department-directory" aria-label="Department directory">
            {departments.map((department) => (
              <button type="button" className="admin-department-directory-card" key={department.id} onClick={() => setSelectedDepartmentId(department.id)}>
                <span className="admin-department-directory-avatar" aria-hidden="true">{department.name.slice(0, 1).toUpperCase()}</span>
                <span className="admin-department-directory-copy">
                  <strong>{department.name}</strong>
                  <small>{department.description || 'Department team'}</small>
                </span>
                <span className="admin-feature-count">{department.members.length} members</span>
                <span className="admin-department-directory-arrow" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </>
      )}

      {activeControl && selectedDepartment && (
        <div className="department-control-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy) setActiveControl('')
        }}>
          <section className="department-control-modal" role="dialog" aria-modal="true" aria-labelledby="department-control-title">
            <header className="department-control-modal-header">
              <div><span className="eyebrow">{selectedDepartment.name}</span><h2 id="department-control-title">{controlTitle}</h2></div>
              <button type="button" aria-label="Close department control" onClick={() => setActiveControl('')}>×</button>
            </header>

            {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
            {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}

            {activeControl === 'settings' && (
              <form className="department-control-modal-body" onSubmit={(event) => saveDepartment(event, selectedDepartment)}>
                <label className="admin-field"><span>Department name</span><input name="name" defaultValue={selectedDepartment.name} required minLength={2} maxLength={80} /></label>
                <label className="admin-field"><span>Description</span><input name="description" defaultValue={selectedDepartment.description} maxLength={500} /></label>
                <label className="admin-field"><span>Department operations menu (one item per line)</span>
                  <textarea name="menuItems" maxLength={1000} rows={5} value={menuDrafts[selectedDepartment.id] ?? ''} onChange={(event) => setMenuDrafts((drafts) => ({ ...drafts, [selectedDepartment.id]: event.target.value }))} />
                  <small className="admin-field-help">Use up to 12 items. Weekly reports is available for Evangelism reporting.</small>
                </label>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save department settings'}</button>
              </form>
            )}

            {activeControl === 'assign' && (
              <form className="department-control-modal-body" onSubmit={(event) => addMember(event, selectedDepartment.id)}>
                <div className="admin-search-form department-control-search">
                  <label className="admin-field admin-search-field"><span>Find a member</span><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Search by name, email or phone" maxLength={80} /></label>
                  <button className="button button-outline" type="button" onClick={() => searchMembers({ preventDefault: () => {} })}>Search</button>
                </div>
                <label className="admin-field"><span>Member</span>
                  <SearchableSelect ariaLabel="Member to assign" value={selectedMember} onChange={(value) => {
                    setSelectedMember(value)
                    setPosition('member')
                  }} placeholder="Search and select a member" options={[
                    { value: '', label: 'Select a member', disabled: true },
                    ...members.filter((member) => member.status === 'active').map((member) => {
                      const accountType = member.role === 'worker'
                        ? 'Worker'
                        : member.role === 'pastoral_team'
                          ? 'Pastoral team'
                          : 'Member'
                      return {
                        value: member.id,
                        label: `${member.displayName} — ${accountType} · ${member.email || member.phone || 'No contact'}`,
                        group: accountType === 'Pastoral team'
                          ? 'Pastoral team'
                          : accountType === 'Worker'
                            ? 'Workers'
                            : 'Members',
                      }
                    }),
                  ]} />
                </label>
                <label className="admin-field"><span>Department position</span>
                  <SearchableSelect
                    ariaLabel="Department position"
                    value={position}
                    onChange={setPosition}
                    options={getDepartmentPositionOptions(selectedDepartment, selectedMemberProfile?.role)}
                  />
                </label>
                <button className="button button-primary" disabled={busy || !selectedMember} type="submit">{busy ? 'Assigning…' : 'Assign to department'}</button>
              </form>
            )}

            {activeControl === 'roster' && (
              <div className="department-control-modal-body">
                {selectedDepartment.members.map((membership) => (
                  <div className="admin-department-member" key={membership.id}>
                    <span><strong>{membership.profile?.display_name || 'Member'}</strong><small>{getDepartmentPositionLabel(membership.position)} · {membership.profile?.role || 'member'}</small></span>
                    <button className="admin-remove-button" disabled={busy} onClick={() => removeMember(selectedDepartment.id, membership.profile.id)} type="button">Remove</button>
                  </div>
                ))}
                {selectedDepartment.members.length === 0 && <p className="admin-muted">No members assigned yet.</p>}
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
