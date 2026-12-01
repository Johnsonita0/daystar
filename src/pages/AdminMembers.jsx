import { useEffect, useState } from 'react'
import { fetchAdminMembers, updateAdminMember } from '../services/api.js'
import '../styles/admin-management.css'

export default function AdminMembers({ accessToken, user }) {
  const [members, setMembers] = useState([])
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchAdminMembers({ search: query, accessToken, signal: controller.signal })
      .then(setMembers)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, query])

  async function saveMember(event, member) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusyId(member.id)
    setActionError('')
    setNotice('')
    try {
      const updated = await updateAdminMember(member.id, {
        displayName: form.get('displayName'),
        role: form.get('role'),
        status: form.get('status'),
      }, accessToken)
      setMembers((current) => current.map((item) => item.id === member.id ? updated : item))
      setNotice(`Saved changes for ${updated.displayName}.`)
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
          <span className="eyebrow">PARISH DIRECTORY</span>
          <h1>Members</h1>
          <p>Find a member, review their contact details, and update their profile or worker access.</p>
        </div>
        <span className="admin-feature-count">{members.length} shown</span>
      </header>

      <form className="admin-search-form" onSubmit={(event) => {
        event.preventDefault()
        setQuery(search.trim())
      }}>
        <label className="admin-field admin-search-field">
          <span>Search members</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email, or phone"
            maxLength={80}
          />
        </label>
        <button className="button button-primary" type="submit">Search</button>
      </form>

      {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
      {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
      {loadError && <div className="admin-message admin-message-error" role="alert">
        {loadError} <button className="text-link" onClick={() => setQuery((value) => `${value} `)}>Try again</button>
      </div>}
      {loading ? <p className="dashboard-loading" role="status">Loading member directory…</p> : null}
      {!loading && !loadError && members.length === 0 && (
        <div className="admin-empty-state"><h2>No members found</h2><p>Try a different name, email, or phone number.</p></div>
      )}

      <div className="admin-member-list">
        {members.map((member) => {
          const protectedAccount = member.role === 'admin' || member.id === user.id
          return (
            <article className="admin-member-card" key={member.id}>
              <div className="admin-member-details">
                <span className="admin-member-avatar">{member.displayName?.[0]?.toUpperCase() || 'M'}</span>
                <div>
                  <h2>{member.displayName}</h2>
                  <p>{member.email || 'No email on file'} <span>·</span> {member.phone || 'No phone on file'}</p>
                  <span className={`admin-status-pill admin-status-${member.status}`}>{member.status}</span>
                </div>
              </div>
              {protectedAccount ? (
                <p className="admin-protected-note">
                  {member.role === 'admin' ? 'Administrator profile is protected.' : 'Your own profile cannot be changed here.'}
                </p>
              ) : (
                <form className="admin-member-edit" onSubmit={(event) => saveMember(event, member)}>
                  <label className="admin-field">
                    <span>Display name</span>
                    <input name="displayName" required minLength={2} maxLength={80} defaultValue={member.displayName} />
                  </label>
                  <label className="admin-field">
                    <span>Account role</span>
                    <select name="role" defaultValue={member.role}>
                      <option value="member">Member</option>
                      <option value="worker">Worker</option>
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Status</span>
                    <select name="status" defaultValue={member.status}>
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </label>
                  <button className="button button-primary" disabled={busyId === member.id} type="submit">
                    {busyId === member.id ? 'Saving…' : 'Save profile'}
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
