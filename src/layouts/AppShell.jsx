import Icon from '../components/Icon.jsx'

const primaryNavigation = [
  { label: 'Home', icon: 'home' },
  { label: 'Bible', icon: 'bible' },
  { label: 'Community', icon: 'community' },
  { label: 'Workspace', icon: 'workspace' },
]

const moreNavigation = [
  { label: 'Events', icon: 'events' },
  { label: 'Announcements', icon: 'announcements' },
  { label: 'Business Board', icon: 'business' },
]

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

export default function AppShell({ activePage, onNavigate, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); onNavigate('Home') }}>
          <img src="/logo/logo%201.png" alt="RCCG Daystar Parish" className="brand-logo" />
        </a>
        <div className="parish-label">RCCG DAYSTAR PARISH</div>
        <nav className="side-navigation" aria-label="Main navigation">
          <p className="nav-heading">YOUR PARISH</p>
          {primaryNavigation.map((item) => (
            <NavigationLink key={item.label} item={item} activePage={activePage} onNavigate={onNavigate} />
          ))}
          <p className="nav-heading nav-heading-spaced">EXPLORE</p>
          {moreNavigation.map((item) => (
            <NavigationLink key={item.label} item={item} activePage={activePage} onNavigate={onNavigate} />
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-avatar">D</div>
          <div>
            <strong>Daystar family</strong>
            <span>Member</span>
          </div>
          <button className="profile-link" aria-label="Open profile" onClick={() => onNavigate('My Profile')}>
            <Icon name="chevron" size={17} />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <a className="mobile-brand" href="#" onClick={(event) => { event.preventDefault(); onNavigate('Home') }}>
            <img src="/logo/logo%202.png" alt="Daystar Connect" />
          </a>
          <div className="breadcrumb">
            <span>RCCG Daystar Parish</span>
            <Icon name="chevron" size={15} />
            <strong>{activePage === 'Home' ? 'Member workspace' : activePage}</strong>
          </div>
          <div className="topbar-actions">
            <span className="member-badge"><span /> Member workspace</span>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Icon name="bell" size={20} />
              <i />
            </button>
            <button className="topbar-avatar" aria-label="Open profile" onClick={() => onNavigate('My Profile')}>D</button>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>

      <nav className="mobile-navigation" aria-label="Main navigation">
        {[...primaryNavigation, { label: 'More', icon: 'business' }].map((item) => (
          <button
            key={item.label}
            className={`mobile-nav-link${activePage === item.label ? ' is-active' : ''}`}
            onClick={() => onNavigate(item.label === 'More' ? 'Business Board' : item.label)}
            aria-current={activePage === item.label ? 'page' : undefined}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
