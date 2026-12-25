import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import PushNotificationSettings from '../components/PushNotificationSettings.jsx'
import { notifyToast, useNotifications } from '../components/Toast.jsx'
import {
  markAllAppNotificationsRead,
  markAppNotificationRead,
} from '../services/api.js'
import { checkForPwaUpdate } from '../pwa/updateServiceWorker.js'
import { getDisplayName, getGreetingName, getTimeGreeting } from '../utils/greeting.js'
import { isAdminRole } from '../utils/roles.js'

const navigationByRole = {
  member: {
    section: 'YOUR PARISH',
    workspace: 'Member workspace',
    homePage: 'Home',
    primary: [
      { label: 'Home', icon: 'home' },
      { label: 'Bible', icon: 'bible' },
      { label: 'Offering', icon: 'offering' },
    ],
    more: [
      { label: 'Workspace', icon: 'workspace', description: 'Your parish tools and saved activity' },
      { label: 'Department Workspace', icon: 'community', description: 'Operations menus for your departments' },
      { label: 'Community', icon: 'community', description: 'Parish community' },
      { label: 'Prayer Requests', icon: 'community', description: 'Submit and manage prayer requests' },
      { label: 'Events', icon: 'events', description: 'Programmes and registration' },
      { label: 'Announcements', icon: 'announcements', description: 'Updates from the parish' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Notes', icon: 'note', description: 'View your saved Bible notes' },
      { label: 'ID Card', icon: 'profile', description: 'Download or print your Daystar identification card' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Watch live services' },
      { label: 'Photo Gallery', icon: 'community', description: 'Browse service photos and save favorites' },
      { label: 'Business Board', icon: 'business', description: 'Member businesses and adverts' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
      { label: 'Settings', icon: 'settings', description: 'Set your default Bible translation' },
    ],
  },
  guest: {
    section: 'GUEST ACCESS',
    workspace: 'Guest reading',
    homePage: 'Guest Home',
    primary: [
      { label: 'Guest Home', icon: 'home' },
      { label: 'Bible', icon: 'bible' },
    ],
    more: [
      { label: 'Daily Devotional', icon: 'events', description: 'Read parish-published devotional content' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Browse parish-published lessons' },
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
      { label: 'Evangelism Report', icon: 'community' },
    ],
    more: [
      { label: 'Department Workspace', icon: 'community', description: 'Operations menus for your departments' },
      { label: 'Community', icon: 'community', description: 'Parish community' },
      { label: 'Prayer Requests', icon: 'community', description: 'Submit and manage prayer requests' },
      { label: 'Offering', icon: 'offering', description: 'View parish offering account details' },
      { label: 'Department Management', icon: 'community', description: 'Department controls for Heads of Department' },
      { label: 'Inventory', icon: 'business', description: 'Submit inventory updates and requisitions' },
      { label: 'Events', icon: 'events', description: 'Programmes and registration' },
      { label: 'Announcements', icon: 'announcements', description: 'Updates from the parish' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Bible', icon: 'bible', description: 'Read open-licensed Yoruba, Igbo and English translations' },
      { label: 'Notes', icon: 'note', description: 'View your saved Bible notes' },
      { label: 'ID Card', icon: 'profile', description: 'Download or print your Daystar identification card' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Watch live services' },
      { label: 'Photo Gallery', icon: 'community', description: 'Browse service photos and save favorites' },
      { label: 'Business Board', icon: 'business', description: 'Member businesses and adverts' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
      { label: 'Settings', icon: 'settings', description: 'Set your default Bible translation' },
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
      { label: 'Bulk SMS', icon: 'announcements', description: 'Send bulk SMS and seasonal email greetings to all profiles' },
      { label: 'Seasonal Email', icon: 'announcements', description: 'Preview recipients and send Christmas or New Year email greetings' },
      { label: 'Landing Page', icon: 'workspace', description: 'Edit public parish website content and photos' },
      { label: 'Offering', icon: 'offering', description: 'Manage approved parish offering account details' },
      { label: 'Visit Planner', icon: 'events', description: 'Review prospective visitor requests' },
      { label: 'Departments', icon: 'community', description: 'Manage department members and leaders' },
      { label: 'Inventory', icon: 'business', description: 'Review inventory updates and requisitions' },
      { label: 'Income & Expenses', icon: 'offering', description: 'Record and export parish income and expense reports' },
      { label: 'Community', icon: 'community', description: 'Join birthday discussions and private group chats' },
      { label: 'Prayer Requests', icon: 'community', description: 'Review and pray for member requests' },
      { label: 'Evangelism Reports', icon: 'community', description: 'Review weekly worker reports and follow up' },
      { label: 'Content', icon: 'bible', description: 'Publish sermons, lessons and devotionals' },
      { label: 'Announcements', icon: 'announcements', description: 'Publish parish updates' },
      { label: 'Sermons', icon: 'bible', description: 'Read published sermons' },
      { label: 'Bible', icon: 'bible', description: 'Read open-licensed Yoruba, Igbo and English translations' },
      { label: 'Notes', icon: 'note', description: 'View your saved Bible notes' },
      { label: 'ID Card', icon: 'profile', description: 'Download or print your Daystar identification card' },
      { label: 'Sunday School Lessons', icon: 'workspace', description: 'Study published weekly lessons' },
      { label: 'Daily Devotional', icon: 'events', description: 'Read the daily devotional' },
      { label: 'Live Stream', icon: 'clock', description: 'Manage and watch live services' },
      { label: 'Photo Gallery', icon: 'community', description: 'Browse service photos and save favorites' },
      { label: 'Events', icon: 'events', description: 'Create and manage programmes' },
      { label: 'My Profile', icon: 'profile', description: 'Your personal details' },
      { label: 'Settings', icon: 'settings', description: 'Set your default Bible translation' },
    ],
  },
}

export function getNavigationForRole(role) {
  if (role === 'pastoral_team') return navigationByRole.admin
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

function ProfileAvatar({ className, displayName, user }) {
  const image = isAdminRole(user.role) ? '/logo/logo%201.png' : user.avatarUrl
  return (
    <span className={`${className} profile-avatar${isAdminRole(user.role) ? ' is-admin-avatar' : ''}`} aria-label={`${displayName} profile`}>
      {image ? <img src={image} alt="" /> : displayName[0].toUpperCase()}
    </span>
  )
}

export default function AppShell({
  activePage,
  accessToken,
  onNavigate,
  onSignOut,
  onRefresh,
  realtimeStatus,
  user,
  children,
}) {
  const navigation = getNavigationForRole(user.role)
  const displayName = getDisplayName(user)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [topbarTime, setTopbarTime] = useState(() => new Date())
  const profileMenuRef = useRef(null)
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useNotifications()

  async function handleRefresh() {
    if (isRefreshing) return
    setIsRefreshing(true)
    const startedAt = Date.now()

    try {
      const results = await Promise.allSettled([
        Promise.resolve().then(() => onRefresh?.()),
        checkForPwaUpdate('serviceWorker' in navigator ? navigator.serviceWorker : null),
      ])
      if (results.some((result) => result.status === 'rejected')) {
        notifyToast('Could not check for the latest app update. Please try again.', 'error')
      }
      const visibleDuration = Math.max(0, 450 - (Date.now() - startedAt))
      if (visibleDuration) {
        await new Promise((resolve) => window.setTimeout(resolve, visibleDuration))
      }
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => setTopbarTime(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!notificationsOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [notificationsOpen])

  useEffect(() => {
    if (!profileMenuOpen) return undefined
    function closeProfileMenu(event) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false)
        return
      }
      if (!profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false)
    }
    window.addEventListener('pointerdown', closeProfileMenu)
    window.addEventListener('keydown', closeProfileMenu)
    return () => {
      window.removeEventListener('pointerdown', closeProfileMenu)
      window.removeEventListener('keydown', closeProfileMenu)
    }
  }, [profileMenuOpen])

  function goHome(event) {
    event.preventDefault()
    onNavigate(navigation.homePage)
  }

  function formatNotificationTime(value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Recently'
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  }

  function openNotification(notification) {
    if (!notification || typeof notification !== 'object') return
    if (!notification.read) {
      markNotificationRead(notification.id)
      if (notification.persistent && typeof notification.id === 'string' && /^[0-9a-f-]{36}$/i.test(notification.id)) {
        markAppNotificationRead(notification.id, accessToken).catch((error) => {
          notifyToast(error.message || 'The notification could not be marked as read.', 'error')
        })
      }

    }
    const availablePages = [
      navigation.homePage,
      ...navigation.primary.map((item) => item.label),
      ...navigation.more.map((item) => item.label),
    ]
    const destination = availablePages.includes(notification.destination)
      ? notification.destination
      : navigation.homePage
    setNotificationsOpen(false)
    onNavigate(destination)
  }

  function markAllAsRead() {
    const hasUnreadPersistent = notifications.some(
      (notification) => notification.persistent && !notification.read,
    )
    markAllNotificationsRead()
    if (hasUnreadPersistent) {
      markAllAppNotificationsRead(accessToken).catch((error) => {
        notifyToast(error.message || 'Your notifications could not be updated.', 'error')
      })
    }
  }

  function openProfile() {
    setProfileMenuOpen(false)
    onNavigate('My Profile')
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
          <ProfileAvatar className="sidebar-avatar" displayName={displayName} user={user} />
          <div>
            <strong>{displayName}</strong>
            <span>{user.role}</span>
          </div>
          <button className="sidebar-signout" onClick={onSignOut}>
            {user.role === 'guest' ? 'Exit guest mode' : 'Sign out'}
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <a className="mobile-brand" href="#" onClick={goHome}>
            <img src="/logo/logo%202.png" alt="Daystar Connect" />
            <span className="mobile-brand-context">
              <strong>{getTimeGreeting(topbarTime)}, {getGreetingName(user)}</strong>
              <small>
                {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).format(topbarTime)} · {new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(topbarTime)}
              </small>
            </span>
          </a>
          <div className="topbar-greeting">
            <strong>{getTimeGreeting(topbarTime)}, {getGreetingName(user)}</strong>
            <small>
              {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).format(topbarTime)} · {new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(topbarTime)}
            </small>
          </div>
          <div className="breadcrumb">
            <span>RCCG Daystar Parish</span>
            <Icon name="chevron" size={15} />
            <strong>{activePage === navigation.homePage ? navigation.workspace : activePage}</strong>
          </div>
          <div className="topbar-actions">
            <span className="member-badge"><span /> {navigation.workspace}</span>
            <span
              className={`live-update-status is-${realtimeStatus}`}
              role="status"
              aria-label={realtimeStatus === 'connected'
                ? 'Live updates connected'
                : realtimeStatus === 'unavailable'
                  ? 'Live updates unavailable'
                  : 'Connecting live updates'}
              title={realtimeStatus === 'connected'
                ? 'Live updates connected'
                : realtimeStatus === 'unavailable'
                  ? 'Live updates unavailable'
                  : 'Connecting live updates'}
            ><span /></span>
            <button
              className={`icon-button refresh-button${isRefreshing ? ' is-refreshing' : ''}`}
              aria-label={isRefreshing ? 'Refreshing latest data' : 'Refresh latest data'}
              aria-busy={isRefreshing}
              title="Refresh latest data"
              onClick={handleRefresh}
              disabled={isRefreshing}
              type="button"
            >
              <Icon name="refresh" size={19} />
            </button>
            {user.role !== 'guest' && <button
              className="icon-button notification-button"
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
              aria-haspopup="dialog"
              aria-expanded={notificationsOpen}
              onClick={() => {
                setProfileMenuOpen(false)
                setNotificationsOpen(true)
              }}
            >
              <Icon name="bell" size={20} />
              {unreadCount > 0 && (
                <span className="notification-count" aria-hidden="true">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>}
            <div className="topbar-profile" ref={profileMenuRef}>
              <button
                className="topbar-profile-button"
                aria-label={`Profile menu for ${displayName}`}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                onClick={() => {
                  setNotificationsOpen(false)
                  setProfileMenuOpen((open) => !open)
                }}
              >
                <ProfileAvatar className="topbar-avatar" displayName={displayName} user={user} />
              </button>
              {profileMenuOpen && (
                <div className="profile-menu" role="menu" aria-label="Profile menu">
                  <div className="profile-menu-heading">
                    <strong>{displayName}</strong>
                    <small>{user.role === 'guest' ? 'Guest mode' : user.role}</small>
                  </div>
                  {user.role !== 'guest' && <button
                    className="profile-menu-item"
                    role="menuitem"
                    aria-current={activePage === 'My Profile' ? 'page' : undefined}
                    onClick={openProfile}
                    type="button"
                  >
                    My profile
                  </button>}
                  <button
                    className="profile-menu-item profile-menu-signout"
                    role="menuitem"
                    onClick={onSignOut}
                    type="button"
                  >
                    {user.role === 'guest' ? 'Exit guest mode' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="page-content">
          {accessToken && user.role !== 'guest' && activePage !== 'Settings' && (
            <PushNotificationSettings accessToken={accessToken} promptOnly />
          )}
          {children}
        </main>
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
      {notificationsOpen && (
        <div
          className="notification-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setNotificationsOpen(false)
          }}
        >
          <section className="notification-modal" role="dialog" aria-modal="true" aria-labelledby="notification-modal-title">
            <header className="notification-modal-header">
              <div>
                <span className="eyebrow">DAYSTAR CONNECT</span>
                <h2 id="notification-modal-title">Recent notifications</h2>
              </div>
              <button
                className="notification-modal-close"
                aria-label="Close notifications"
                onClick={() => setNotificationsOpen(false)}
              >
                ×
              </button>
            </header>
            {notifications.length > 0 ? (
              <>
                <button
                  className="notification-mark-read"
                  onClick={markAllAsRead}
                  type="button"
                >
                  Mark all as read
                </button>
                <div className="notification-list">
                  {notifications.map((notification) => (
                    <button
                      className={`notification-item${notification.read ? '' : ' is-unread'}`}
                      key={notification.id}
                      onClick={() => openNotification(notification)}
                      type="button"
                    >
                      <span className={`notification-item-indicator notification-item-${notification.type}`} aria-hidden="true" />
                      <span className="notification-item-copy">
                        <strong>{notification.message}</strong>
                        <small>Open {notification.destination || navigation.homePage}</small>
                        <time dateTime={Number.isNaN(new Date(notification.createdAt).getTime()) ? undefined : new Date(notification.createdAt).toISOString()}>
                          {formatNotificationTime(notification.createdAt)}
                        </time>
                      </span>
                      <Icon name="chevron" size={16} />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="notification-empty">
                <Icon name="bell" size={22} />
                <p>You’re all caught up. New updates will appear here.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
