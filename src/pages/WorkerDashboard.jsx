import AdsBoard from '../components/AdsBoard.jsx'
import BirthdayGreeting from '../components/BirthdayGreeting.jsx'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import DashboardUpdatesCarousel from '../components/DashboardUpdatesCarousel.jsx'
import ParishAnnouncement from '../components/ParishAnnouncement.jsx'
import { getDisplayName, getTimeGreeting } from '../utils/greeting.js'
import '../styles/worker-dashboard.css'

export default function WorkerDashboard({ user, accessToken, menuItems, onNavigate }) {
  return (
    <div className="worker-dashboard">
      <AdsBoard onNavigate={onNavigate} />
      <ParishAnnouncement onNavigate={onNavigate} />
      <section className="worker-welcome">
        <span className="eyebrow"><span className="eyebrow-dot" /> WORKER WORKSPACE</span>
        <h1>{getTimeGreeting()}, {getDisplayName(user)}.</h1>
        <p>Submit your weekly Evangelism report and open your department operations menu.</p>
      </section>
      <BirthdayGreeting user={user} destination="Workspace" />
      <TodayBirthdayCelebrations accessToken={accessToken} />
      <DashboardUpdatesCarousel
        role={user.role}
        accessToken={accessToken}
        menuItems={menuItems}
        onNavigate={onNavigate}
      />
      <section className="worker-next-phase">
        <span>WORKER TOOLS</span>
        <h2>Your department dashboard is next</h2>
        <p>Tasks, duty rosters and department notices will appear here.</p>
      </section>
    </div>
  )
}
