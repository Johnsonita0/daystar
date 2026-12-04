import { useEffect, useState } from 'react'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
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
          position === 'head' && membership.position === 'head'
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
      setNotice(position === 'head' ? 'Head of department appointed.' : 'Department position saved.')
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

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PARISH ORGANIZATION</span>
          <h1>Departments</h1>
          <p>Create departments, appoint a member or worker as Head of Department, add executives, and manage each team.</p>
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

      <form className="admin-search-form" onSubmit={searchMembers}>
        <label className="admin-field admin-search-field">
          <span>Find a member to assign</span>
          <input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Search by name, email, or phone" maxLength={80} />
        </label>
        <button className="button button-outline" type="submit">Search directory</button>
      </form>

      {loadError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading departments</button>}
      {loading ? <p className="dashboard-loading" role="status">Loading departments…</p> : null}
      {!loading && !loadError && departments.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title="No departments yet"
          description="Create a department, then assign its head and members."
        />
      )}

      <div className="admin-department-list">
        {departments.map((department) => (
          <article className="admin-form-card" key={department.id}>
            <header className="admin-department-heading">
              <div><h2>{department.name}</h2><p>{department.description || 'No description'}</p></div>
              <span className="admin-feature-count">{department.members.length} members</span>
            </header>
            <form className="admin-department-settings" onSubmit={(event) => saveDepartment(event, department)}>
              <label className="admin-field">
                <span>Editable department name</span>
                <input name="name" defaultValue={department.name} required minLength={2} maxLength={80} />
              </label>
              <label className="admin-field">
                <span>Description</span>
                <input name="description" defaultValue={department.description} maxLength={500} />
              </label>
              <label className="admin-field admin-field-wide">
                <span>Department operations menu (one item per line)</span>
                <textarea
                  name="menuItems"
                  maxLength={1000}
                  onChange={(event) => setMenuDrafts((drafts) => ({
                    ...drafts,
                    [department.id]: event.target.value,
                  }))}
                  rows={4}
                  value={menuDrafts[department.id] ?? ''}
                />
                <small>Use up to 12 items. “Weekly reports” is the active Evangelism reporting workflow; other menu items can be expanded as your team defines them.</small>
              </label>
              <button className="button button-outline" disabled={busy} type="submit">Save department settings</button>
            </form>
            <form className="admin-assignment-form" onSubmit={(event) => addMember(event, department.id)}>
              <label className="admin-field">
                <span>Member</span>
                <SearchableSelect
                  ariaLabel="Member to assign"
                  value={selectedMember}
                  onChange={setSelectedMember}
                  placeholder="Search and select a member"
                  options={[
                    { value: '', label: 'Select a member', disabled: true },
                    ...members.filter((member) => member.status === 'active').map((member) => ({
                      value: member.id,
                      label: `${member.displayName} — ${member.email || member.phone || member.role}`,
                    })),
                  ]}
                />
              </label>
              <label className="admin-field">
                <span>Department position</span>
                <SearchableSelect
                  ariaLabel="Department position"
                  value={position}
                  onChange={setPosition}
                  options={[
                    { value: 'member', label: 'Member' },
                    { value: 'executive', label: 'Executive' },
                    { value: 'head', label: 'Head of department' },
                  ]}
                />
              </label>
              <button className="button button-primary" disabled={busy || !members.length} type="submit">Assign</button>
            </form>
            <div className="admin-department-members">
              {department.members.map((membership) => (
                <div className="admin-department-member" key={membership.id}>
                  <span><strong>{membership.profile?.display_name || 'Member'}</strong><small>{membership.position.replace('_', ' ')} · {membership.profile?.role || 'member'}</small></span>
                  <button className="admin-remove-button" disabled={busy} onClick={() => removeMember(department.id, membership.profile.id)} type="button">Remove</button>
                </div>
              ))}
              {department.members.length === 0 && <p className="admin-muted">No members assigned yet.</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
