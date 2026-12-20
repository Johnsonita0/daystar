import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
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
import { isAdminRole } from '../utils/roles.js'
import '../styles/dashboard-updates.css'

const publicContentFeeds = [
  ['announcements', 'announcement'],
  ['sermons', 'sermon'],
]

function getFeedForMenu(item, role) {
  const feeds = {
    'Announcements': 'announcements',
    'Sermons': 'sermons',
    'Live Stream': 'liveStream',
    'Photo Gallery': 'servicePhotos',
    'Business Board': 'businesses',
    'Business Ads': 'adminDashboard',
    'Members': 'adminMembers',
    'Departments': 'adminDepartments',
    'Visit Planner': 'adminVisitorPlans',
    'Content': 'adminContent',
  }
  if (item.label === 'Community' && isAdminRole(role)) return 'adminDepartments'
  if (item.label === 'Events' || item.label === 'Bible') return 'dashboard'
  if (['Overview', 'Home', 'Workspace'].includes(item.label)) {
    return isAdminRole(role) ? 'adminDashboard' : 'dashboard'
  }
  return feeds[item.label] || ''
}

function getRecords(item, role, feeds) {
  if (item.label === 'Overview' && isAdminRole(role)) {
    const metrics = feeds.adminDashboard?.metrics
    if (!metrics) return feeds.adminDashboard?.pendingAds || []
    return [
      { title: `${metrics.members} active members`, detail: 'Parish community' },
      { title: `${metrics.workers} active workers`, detail: 'Worker team' },
      { title: `${metrics.pendingAds} adverts awaiting review`, detail: 'Business Ads' },
    ]
  }
  if (item.label === 'Business Ads' && isAdminRole(role)) {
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
  if (item.label === 'Departments' || (item.label === 'Community' && isAdminRole(role))) {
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
    || record.event_date
    || record.start_date
  const formattedDate = date && !Number.isNaN(new Date(date).getTime())
    ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(date))
    : ''
  return { title, detail, date: formattedDate }
}

function getRecordTimestamp(record) {
  if (!record || typeof record !== 'object') return 0
  const date = record.published_at
    || record.created_at
    || record.submittedAt
    || record.submitted_at
    || record.serviceDate
    || record.event_date
    || record.start_date
  const timestamp = date ? new Date(date).getTime() : 0
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function getLatestRecords(records) {
  return [...records]
    .sort((first, second) => getRecordTimestamp(second) - getRecordTimestamp(first))
    .slice(0, 3)
}

export default function DashboardUpdatesCarousel({
  role,
  accessToken,
  menuItems,
  onNavigate,
  initialDashboard,
  adminDashboard,
}) {
  const realtimeRefresh = useAppDataRefresh()
  const [feeds, setFeeds] = useState({
    ...(initialDashboard ? { dashboard: initialDashboard } : {}),
    ...(adminDashboard ? { adminDashboard } : {}),
  })
  const [feedErrors, setFeedErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [retryToken, setRetryToken] = useState(0)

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
    if (isAdminRole(role)) {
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
  }, [accessToken, adminDashboard, initialDashboard, realtimeRefresh, retryToken, role])

  if (!menuItems.length) return null

  return (
    <section className="dashboard-updates" aria-label="Recent updates by menu">
      <header className="dashboard-updates-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h2>Recent updates by menu</h2>
        </div>
      </header>
      <div className="dashboard-updates-grid">
        {menuItems.map((item) => {
          const feed = getFeedForMenu(item, role)
          return (
            <DashboardMenuCard
              key={item.label}
              item={item}
              loading={loading}
              feedError={feed ? feedErrors[feed] : ''}
              records={getLatestRecords(getRecords(item, role, feeds))}
              onOpen={() => onNavigate(item.label)}
              onRetry={() => setRetryToken((value) => value + 1)}
            />
          )
        })}
      </div>
    </section>
  )
}

function DashboardMenuCard({ item, loading, feedError, records, onOpen, onRetry }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const comingSoon = ['Sunday School Lessons', 'Daily Devotional'].includes(item.label)

  useEffect(() => {
    if (paused || records.length < 2) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % records.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [paused, records.length])

  useEffect(() => {
    if (activeIndex >= records.length) setActiveIndex(0)
  }, [activeIndex, records.length])

  const record = records[activeIndex]
  const update = record ? getUpdateText(record) : null
  const titleId = `dashboard-menu-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  return (
    <article
      className="dashboard-menu-card"
      aria-labelledby={titleId}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
      }}
    >
      <header className="dashboard-menu-card-heading">
        <span className="dashboard-updates-icon"><Icon name={item.icon} size={19} /></span>
        <span className="dashboard-menu-card-title">
          <h3 id={titleId}>{item.label}</h3>
          <small>{item.description || 'Recent activity from this menu'}</small>
        </span>
        <button className="text-link" onClick={onOpen} type="button">Open</button>
      </header>
      <div className="dashboard-menu-card-content">
        {loading ? (
          <p className="dashboard-updates-empty dashboard-loading" role="status">Loading updates…</p>
        ) : feedError ? (
          <div className="dashboard-updates-error" role="alert">
            <p>{feedError}</p>
            <button className="text-link" onClick={onRetry} type="button">Retry</button>
          </div>
        ) : update ? (
          <div className="dashboard-menu-update" aria-live="polite">
            <strong>{update.title}</strong>
            {update.detail && <small>{update.detail}</small>}
            {update.date && <time>{update.date}</time>}
          </div>
        ) : (
          <p className="dashboard-updates-empty">
            {comingSoon ? 'Coming soon. This section is being prepared.' : 'No recent updates yet.'}
          </p>
        )}
      </div>
      {!loading && !feedError && records.length > 1 && (
        <div className="dashboard-menu-pagination" aria-label={`${item.label} recent updates`}>
          {records.map((entry, index) => (
            <button
              aria-label={`Show update ${index + 1} of ${records.length}`}
              aria-current={index === activeIndex ? 'true' : undefined}
              className={index === activeIndex ? 'is-active' : ''}
              key={entry.id || `${item.label}-${index}`}
              onClick={() => setActiveIndex(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </article>
  )
}
