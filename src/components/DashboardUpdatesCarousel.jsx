import { useEffect, useState } from 'react'
import {
  fetchAdminContent,
  fetchAdminDashboard,
  fetchAdminDepartments,
  fetchAdminMembers,
  fetchAdminVisitorPlans,
  fetchAdminLandingContent,
  fetchAdvertisements,
  fetchBusinesses,
  fetchDashboard,
  fetchLiveStream,
  fetchPublishedContent,
  fetchServicePhotos,
} from '../services/api.js'
import Icon from './Icon.jsx'
import '../styles/dashboard-updates.css'

const publicContentFeeds = [
  ['announcements', 'announcement'],
  ['sermons', 'sermon'],
  ['lessons', 'sunday_school'],
  ['devotionals', 'devotional'],
]

function getFeedForMenu(item, role) {
  const feeds = {
    'Announcements': 'announcements',
    'Sermons': 'sermons',
    'Sunday School Lessons': 'lessons',
    'Daily Devotional': 'devotionals',
    'Live Stream': 'liveStream',
    'Photo Gallery': 'servicePhotos',
    'Business Board': 'businesses',
    'Business Ads': 'adminDashboard',
    'Members': 'adminMembers',
    'Departments': 'adminDepartments',
    'Visit Planner': 'adminVisitorPlans',
    'Content': 'adminContent',
  }
  if (item.label === 'Community' && role === 'admin') return 'adminDepartments'
  if (item.label === 'Events' || item.label === 'Bible') return 'dashboard'
  if (['Overview', 'Home', 'Workspace'].includes(item.label)) {
    return role === 'admin' ? 'adminDashboard' : 'dashboard'
  }
  return feeds[item.label] || ''
}

function getRecords(item, role, feeds) {
  if (item.label === 'Overview' && role === 'admin') {
    const metrics = feeds.adminDashboard?.metrics
    if (!metrics) return feeds.adminDashboard?.pendingAds || []
    return [
      { title: `${metrics.members} active members`, detail: 'Parish community' },
      { title: `${metrics.workers} active workers`, detail: 'Worker team' },
      { title: `${metrics.pendingAds} adverts awaiting review`, detail: 'Business Ads' },
    ]
  }
  if (item.label === 'Business Ads' && role === 'admin') {
    return feeds.adminDashboard?.pendingAds || []
  }
  if (item.label === 'Live Stream') {
    const stream = feeds.liveStream
    return stream?.title ? [{ ...stream, detail: stream.isLive ? 'Live now' : 'Latest stream details' }] : []
  }
  if (item.label === 'Photo Gallery') return feeds.servicePhotos?.photos || []
  if (item.label === 'Events') return feeds.dashboard?.events || []
  if (item.label === 'Bible') {
    const scripture = feeds.dashboard?.scripture
    return scripture ? [{ title: scripture.reference, detail: scripture.text }] : []
  }
  if (item.label === 'Business Board') return feeds.businesses || []
  if (item.label === 'Members') return feeds.adminMembers || []
  if (item.label === 'Departments' || (item.label === 'Community' && role === 'admin')) {
    return feeds.adminDepartments || []
  }
  if (item.label === 'Visit Planner') return feeds.adminVisitorPlans || []
  if (item.label === 'Content') return feeds.adminContent || []
  if (item.label === 'Landing Page') {
    return feeds.adminLandingContent
      ? [{ title: 'Public parish page content is available', detail: 'Review or update the landing page.' }]
      : []
  }
  if (item.label === 'Home' || item.label === 'Workspace') {
    const scripture = feeds.dashboard?.scripture
    return [
      ...(feeds.announcements || []),
      ...(feeds.dashboard?.events || []),
      ...(feeds.businesses || []),
      ...(scripture ? [{ title: scripture.reference, detail: scripture.text }] : []),
    ]
  }
  const source = getFeedForMenu(item, role)
  const records = feeds[source]
  return Array.isArray(records) ? records : []
}

function getUpdateText(record) {
  if (typeof record === 'string') return { title: record, detail: '' }
  const title = record.title
    || record.name
    || record.business_name
    || record.displayName
    || record.display_name
    || record.caption
    || record.reference
    || 'Recent update'
  const detail = record.body
    || record.description
    || record.detail
    || record.location
    || record.preferred_visit_date
    || record.status
    || ''
  const date = record.published_at
    || record.created_at
    || record.submittedAt
    || record.submitted_at
    || record.serviceDate
  const formattedDate = date && !Number.isNaN(new Date(date).getTime())
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(date))
    : ''
  return { title, detail, date: formattedDate }
}

export default function DashboardUpdatesCarousel({
  role,
  accessToken,
  menuItems,
  onNavigate,
  initialDashboard,
  adminDashboard,
}) {
  const [feeds, setFeeds] = useState({
    ...(initialDashboard ? { dashboard: initialDashboard } : {}),
    ...(adminDashboard ? { adminDashboard } : {}),
  })
  const [feedErrors, setFeedErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [retryToken, setRetryToken] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const requests = {
      dashboard: initialDashboard ? Promise.resolve(initialDashboard) : fetchDashboard({ signal: controller.signal }),
      businesses: fetchBusinesses({ signal: controller.signal }),
      advertisements: fetchAdvertisements({ signal: controller.signal }),
      liveStream: fetchLiveStream({ signal: controller.signal }),
      servicePhotos: fetchServicePhotos(accessToken, { signal: controller.signal }),
    }
    for (const [key, type] of publicContentFeeds) {
      requests[key] = fetchPublishedContent(type, { signal: controller.signal })
    }
    if (role === 'admin') {
      requests.adminDashboard = adminDashboard
        ? Promise.resolve(adminDashboard)
        : fetchAdminDashboard(accessToken, { signal: controller.signal })
      requests.adminMembers = fetchAdminMembers({ limit: 3, accessToken, signal: controller.signal })
      requests.adminDepartments = fetchAdminDepartments(accessToken, { signal: controller.signal })
      requests.adminVisitorPlans = fetchAdminVisitorPlans(accessToken, { signal: controller.signal })
      requests.adminContent = fetchAdminContent('', accessToken, { signal: controller.signal })
      requests.adminLandingContent = fetchAdminLandingContent(accessToken, { signal: controller.signal })
    }

    setLoading(true)
    Promise.all(Object.entries(requests).map(async ([key, request]) => {
      try {
        return { key, value: await request }
      } catch (error) {
        return { key, error }
      }
    })).then((results) => {
      if (controller.signal.aborted) return
      const nextFeeds = {}
      const nextErrors = {}
      for (const result of results) {
        if (result.error) {
          if (result.error.name !== 'AbortError') nextErrors[result.key] = result.error.message
        } else {
          nextFeeds[result.key] = result.value
        }
      }
      setFeeds(nextFeeds)
      setFeedErrors(nextErrors)
      setLoading(false)
    })
    return () => controller.abort()
  }, [accessToken, adminDashboard, initialDashboard, retryToken, role])

  useEffect(() => {
    if (paused || menuItems.length < 2) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % menuItems.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [menuItems.length, paused])

  useEffect(() => {
    if (activeIndex >= menuItems.length) setActiveIndex(0)
  }, [activeIndex, menuItems.length])

  if (!menuItems.length) return null

  const item = menuItems[activeIndex]
  const feed = getFeedForMenu(item, role)
  const feedError = feed ? feedErrors[feed] : ''
  const records = getRecords(item, role, feeds).slice(0, 3)

  return (
    <section
      className="dashboard-updates"
      aria-label="Recent updates from workspace menus"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      <header className="dashboard-updates-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h2>Recent updates</h2>
        </div>
        <div className="dashboard-updates-controls">
          <button
            aria-label="Previous menu updates"
            disabled={menuItems.length < 2}
            onClick={() => setActiveIndex((index) => (index - 1 + menuItems.length) % menuItems.length)}
            type="button"
          >
            <Icon name="chevron" size={16} />
          </button>
          <button
            aria-label="Next menu updates"
            disabled={menuItems.length < 2}
            onClick={() => setActiveIndex((index) => (index + 1) % menuItems.length)}
            type="button"
          >
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </header>
      <article className="dashboard-updates-slide" aria-live="polite">
        <div className="dashboard-updates-menu">
          <span className="dashboard-updates-icon"><Icon name={item.icon} size={20} /></span>
          <span>
            <small>{item.label}</small>
            <strong>{item.description}</strong>
          </span>
          <button className="text-link" onClick={() => onNavigate(item.label)} type="button">Open</button>
        </div>
        <div className="dashboard-updates-content">
          {loading ? (
            <p className="dashboard-updates-empty" role="status">Loading recent updates…</p>
          ) : feedError ? (
            <div className="dashboard-updates-error" role="alert">
              <p>{feedError}</p>
              <button className="text-link" onClick={() => setRetryToken((value) => value + 1)} type="button">Retry</button>
            </div>
          ) : records.length ? (
            <ul>
              {records.map((record, index) => {
                const update = getUpdateText(record)
                return (
                  <li key={record.id || `${item.label}-${index}`}>
                    <span><strong>{update.title}</strong>{update.detail && <small>{update.detail}</small>}</span>
                    {update.date && <time>{update.date}</time>}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="dashboard-updates-empty">
              {feed ? 'No recent updates yet.' : 'This menu is being prepared; updates will appear here when available.'}
            </p>
          )}
        </div>
      </article>
      <div className="dashboard-updates-pagination" aria-label="Menu update slides">
        {menuItems.map((menu, index) => (
          <button
            aria-label={`${menu.label} updates`}
            aria-current={index === activeIndex ? 'true' : undefined}
            className={index === activeIndex ? 'is-active' : ''}
            key={menu.label}
            onClick={() => setActiveIndex(index)}
            type="button"
          />
        ))}
      </div>
    </section>
  )
}
