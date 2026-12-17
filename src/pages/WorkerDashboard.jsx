import { useEffect, useState } from 'react'
import AdsBoard from '../components/AdsBoard.jsx'
import BirthdayGreeting from '../components/BirthdayGreeting.jsx'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import RecentBirthdayComments from '../components/RecentBirthdayComments.jsx'
import ParishAnnouncement from '../components/ParishAnnouncement.jsx'
import { fetchMyDepartmentWorkspaces } from '../services/api.js'
import { getDisplayName, getTimeGreeting } from '../utils/greeting.js'
import '../styles/worker-dashboard.css'

export default function WorkerDashboard({ user, accessToken, menuItems, onNavigate, onOpenBirthdayDiscussion }) {
  const [departments, setDepartments] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    fetchMyDepartmentWorkspaces(accessToken, { signal: controller.signal })
      .then(setDepartments)
      .catch((error) => {
        if (error.name !== 'AbortError') setDepartments([])
      })
    return () => controller.abort()
  }, [accessToken])

  return (
    <div className="worker-dashboard">
      <AdsBoard onNavigate={onNavigate} />
      <ParishAnnouncement onNavigate={onNavigate} returnPage="Workspace" />
      <section className="worker-welcome">
        <span className="eyebrow"><span className="eyebrow-dot" /> WORKER WORKSPACE</span>
        <h1>{getTimeGreeting()}, {getDisplayName(user)}.</h1>
        <p>Submit your weekly Evangelism report and open your department operations menu.</p>
      </section>
      <BirthdayGreeting user={user} destination="Workspace" />
      <TodayBirthdayCelebrations accessToken={accessToken} onOpenCelebrant={onOpenBirthdayDiscussion} />
      <RecentBirthdayComments accessToken={accessToken} onOpenCelebrant={onOpenBirthdayDiscussion} />
      <section className="worker-department-overview">
        <header>
          <div>
            <span>YOUR DEPARTMENTS</span>
            <h2>Department overview</h2>
          </div>
          <button className="text-link" type="button" onClick={() => onNavigate('Department Workspace')}>Open workspace</button>
        </header>
        {departments.length === 0 ? (
          <p>No departments are assigned to you yet.</p>
        ) : (
          <div className="worker-department-grid">
            {departments.map((department) => (
              <button
                className="worker-department-card"
                type="button"
                key={department.id}
                onClick={() => department.position === 'head'
                  ? onNavigate('Department Management')
                  : onNavigate('Department Workspace')}
              >
                <strong>{department.name}</strong>
                <span>{department.position}</span>
                <small>{department.description || 'Department operations'}</small>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
