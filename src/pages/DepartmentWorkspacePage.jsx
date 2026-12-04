import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import { fetchMyDepartmentWorkspaces } from '../services/api.js'
import '../styles/admin-management.css'
import '../styles/evangelism-reports.css'

export default function DepartmentWorkspacePage({ accessToken, onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['departments', 'department_memberships'])
  const [departments, setDepartments] = useState([])
  const [selectedFeature, setSelectedFeature] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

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
              <span className="admin-feature-count">{department.position}</span>
            </header>
            <div className="department-workspace-menu">
              {department.menuItems.map((item) => (
                <button
                  className={`department-workspace-menu-item${selectedFeature?.departmentId === department.id && selectedFeature.label === item ? ' is-active' : ''}`}
                  key={item}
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
              ))}
              {department.menuItems.length === 0 && <p className="admin-muted">The department Head can configure this menu.</p>}
            </div>
          </article>
        ))}
      </div>
      {selectedFeature && (
        <section className="admin-form-card department-feature-placeholder" aria-live="polite">
          <h2>{selectedFeature.departmentName}: {selectedFeature.label}</h2>
          <p className="admin-muted">This team menu is configured. Its dedicated workflow can be added as the department defines its process.</p>
        </section>
      )}
    </section>
  )
}
