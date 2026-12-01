import Icon from '../components/Icon.jsx'
import { getDisplayName } from '../utils/greeting.js'

const navigationByRole = {
  member: {
    section: 'YOUR PARISH',
    workspace: 'Member workspace',
    homePage: 'Home',
    primary: [
      { label: 'Home', icon: 'home' },
      { label: 'Bible', icon: 'bible' },
      { label: 'Community', icon: 'community' },
    ],
    more: [
      { label: 'Workspace', icon: 'workspace', description: 'Your parish tools and saved activity' },
      { label: 'Events', icon: 'events', description: 'Programmes and registration' },
      { label: 'Announcements', icon: 'announcements', description: 'Updates from the parish' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Watch live services' },
      { label: 'Business Board', icon: 'business', description: 'Member businesses and adverts' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
    ],
  },
  worker: {
    section: 'WORKER SPACE',
    workspace: 'Worker workspace',
    homePage: 'Workspace',
    primary: [
      { label: 'Workspace', icon: 'workspace' },
      { label: 'Tasks', icon: 'events' },
      { label: 'Schedule', icon: 'clock' },
    ],
    more: [
      { label: 'Community', icon: 'community', description: 'Parish community' },
      { label: 'Events', icon: 'events', description: 'Programmes and registration' },
      { label: 'Announcements', icon: 'announcements', description: 'Updates from the parish' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Watch live services' },
      { label: 'Business Board', icon: 'business', description: 'Member businesses and adverts' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
    ],
  },
  admin: {
    section: 'ADMINISTRATION',
    workspace: 'Admin workspace',
    homePage: 'Overview',
    primary: [
      { label: 'Overview', icon: 'home' },
      { label: 'Members', icon: 'community' },
      { label: 'Business Ads', icon: 'business' },
    ],
    more: [
      { label: 'Departments', icon: 'community', description: 'Manage department members and leaders' },
      { label: 'Content', icon: 'bible', description: 'Publish sermons, lessons and devotionals' },
      { label: 'Announcements', icon: 'announcements', description: 'Publish parish updates' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Manage and watch live services' },
      { label: 'Events', icon: 'events', description: 'Create and manage programmes' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
    ],
  },
}

export function getNavigationForRole(role) {
  return navigationByRole[role] ?? navigationByRole.member
}

function NavigationLink({ item, activePage, onNavigate }) {
  return (
    <button
      className={`nav-link${activePage === item.label ? ' is-active' : ''}`}
      onClick={() => onNavigate(item.label)}
      aria-current={activePage === item.label ? 'page' : undefined}
    >
      <Icon name={item.icon} size={19} />
      <span>{item.label}</span>
    </button>
  )
}

export default function AppShell({ activePage, onNavigate, onSignOut, user, children }) {
  const navigation = getNavigationForRole(user.role)
  const displayName = getDisplayName(user)
  const initial = displayName[0].toUpperCase()

  function goHome(event) {
    event.preventDefault()
    onNavigate(navigation.homePage)
  }

  return (
    <div className={`app-shell app-shell-${user.role}`}>
      <aside className="sidebar">
        <a className="brand" href="#" onClick={goHome}>
          <img src="/logo/logo%201.png" alt="RCCG Daystar Parish" className="brand-logo" />
        </a>
        <div className="parish-label">RCCG DAYSTAR PARISH</div>
        <nav className="side-navigation" aria-label="Main navigation">
          <p className="nav-heading">{navigation.section}</p>
          {navigation.primary.map((item) => (
            <NavigationLink key={item.label} item={item} activePage={activePage} onNavigate={onNavigate} />
          ))}
          <p className="nav-heading nav-heading-spaced">MORE</p>
          {navigation.more.map((item) => (
            <NavigationLink key={item.label} item={item} activePage={activePage} onNavigate={onNavigate} />
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-avatar">{initial}</div>
          <div>
            <strong>{displayName}</strong>
            <span>{user.role}</span>
          </div>
          <button className="sidebar-signout" onClick={onSignOut}>Sign out</button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <a className="mobile-brand" href="#" onClick={goHome}>
            <img src="/logo/logo%202.png" alt="Daystar Connect" />
          </a>
          <div className="breadcrumb">
            <span>RCCG Daystar Parish</span>
            <Icon name="chevron" size={15} />
            <strong>{activePage === navigation.homePage ? navigation.workspace : activePage}</strong>
          </div>
          <div className="topbar-actions">
            <span className="member-badge"><span /> {navigation.workspace}</span>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Icon name="bell" size={20} />
              <i />
            </button>
            <span className="topbar-avatar" aria-label={`${displayName} profile`}>{initial}</span>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-navigation" aria-label="Main navigation">
        {navigation.primary.map((item) => (
          <button
            key={item.label}
            className={`mobile-nav-link${activePage === item.label ? ' is-active' : ''}`}
            onClick={() => onNavigate(item.label)}
            aria-current={activePage === item.label ? 'page' : undefined}
          >
            <Icon name={item.icon} size={19} />
            <span>{item.label}</span>
          </button>
        ))}
        <button
          className={`mobile-nav-link${activePage === 'More' || navigation.more.some((item) => item.label === activePage) ? ' is-active' : ''}`}
          onClick={() => onNavigate('More')}
          aria-current={activePage === 'More' || navigation.more.some((item) => item.label === activePage) ? 'page' : undefined}
        >
          <span className="more-menu-icon" aria-hidden="true">•••</span>
          <span>More</span>
        </button>
      </nav>
    </div>
  )
}
