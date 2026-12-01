import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import AdsBoard from '../components/AdsBoard.jsx'
import SavedPhotoCarousel from '../components/SavedPhotoCarousel.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchDashboard, fetchPublishedContent } from '../services/api.js'
import { getDisplayName, getTimeGreeting } from '../utils/greeting.js'
import '../styles/ads-board.css'

function SectionHeading({ title, action, onClick }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {action && <button className="text-link" onClick={onClick}>{action}</button>}
    </div>
  )
}

export default function HomePage({ accessToken, onNavigate, user }) {
  const [dashboard, setDashboard] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [announcement, setAnnouncement] = useState(null)
  const [announcementError, setAnnouncementError] = useState('')
  const [announcementReloadToken, setAnnouncementReloadToken] = useState(0)
  useToastMessages([
    { key: 'dashboard-error', message: loadError },
    { key: 'announcement-error', message: announcementError },
  ])
  const today = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date()).toUpperCase()

  useEffect(() => {
    const controller = new AbortController()
    fetchDashboard({ signal: controller.signal })
      .then(setDashboard)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setAnnouncementError('')
    fetchPublishedContent('announcement', { signal: controller.signal })
      .then((items) => setAnnouncement(items[0] || null))
      .catch((error) => {
        if (error.name !== 'AbortError') setAnnouncementError(error.message)
      })
    return () => controller.abort()
  }, [announcementReloadToken])

  const announcementSummary = announcement?.body
    ? `${announcement.body.slice(0, 180)}${announcement.body.length > 180 ? '…' : ''}`
    : 'New parish announcements will appear here.'

  if (loadError) {
    return (
      <div className="dashboard">
        <AdsBoard onNavigate={onNavigate} />
        <section className="dashboard-error">
          <h1>We couldn’t load your parish dashboard</h1>
          <button className="button button-primary" onClick={() => window.location.reload()}>Try again</button>
        </section>
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="dashboard">
        <AdsBoard onNavigate={onNavigate} />
        <p className="dashboard-loading" role="status">Loading your parish dashboard…</p>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <AdsBoard onNavigate={onNavigate} />
      <section className="welcome-row">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> {today}</span>
          <h1>{getTimeGreeting()}, {getDisplayName(user)}.</h1>
          <p>Stay connected. Grow in faith.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true">
          <img src="/logo/logo%202.png" alt="" />
          <small>ONE<br />FAMILY</small>
        </div>
      </section>

      <section className="announcement-card">
        <div className="announcement-icon"><Icon name="announcements" size={22} /></div>
        <div className="announcement-copy">
          <span className="eyebrow">PARISH NOTICE <span className="notice-dot" /></span>
          <h2>{announcementError ? 'Announcements are unavailable' : announcement?.title || 'No new announcements'}</h2>
          <p>{announcementError ? 'Parish updates are temporarily unavailable.' : announcementSummary}</p>
        </div>
        <button
          className="announcement-link"
          onClick={() => announcementError
            ? setAnnouncementReloadToken((token) => token + 1)
            : onNavigate('Announcements')}
        >
          {announcementError ? 'Try again' : 'Read update'}
        </button>
        <div className="announcement-decoration" aria-hidden="true">✦</div>
      </section>

      <SavedPhotoCarousel accessToken={accessToken} onNavigate={onNavigate} />

      <section className="business-section">
        <SectionHeading title="Daystar Business Board" action="View all" onClick={() => onNavigate('Business Board')} />
        <div className="business-promo">
          <div className="promo-icon"><Icon name="business" size={20} /></div>
          <div className="promo-copy">
            <strong>Have a business to share?</strong>
            <span>Support businesses in our church family.</span>
          </div>
          <button className="button button-outline" onClick={() => onNavigate('Business Board')}>Promote your business</button>
        </div>
        <div className="business-grid">
          {dashboard.businesses.map((business) => (
            <article className="business-card" key={business.name}>
              <div className={`business-art ${business.tone}`}>
                <span className="business-initials">{business.initials}</span>
                <span className="verified-mark" aria-label="Parish listed">✓</span>
              </div>
              <div className="business-card-content">
                <span className="business-category">{business.categoryLabel}</span>
                <h3>{business.name}</h3>
                <p>{business.detail}</p>
                <button className="business-link" onClick={() => onNavigate('Business Board')}>View business</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="lower-grid">
        <section className="events-section">
          <SectionHeading title="Upcoming programmes" action="All events" onClick={() => onNavigate('Events')} />
          {dashboard.events.map((event, index) => (
            <button className={`event-card${index ? ' event-card-secondary' : ''}`} key={event.title} onClick={() => onNavigate('Events')}>
              <span className={`event-calendar${event.tone === 'teal' ? ' event-calendar-teal' : ''}`}>
                <small>{event.month}</small><strong>{event.day}</strong>
              </span>
              <span className="event-details">
                <span className={`event-tag${event.tone === 'teal' ? ' event-tag-teal' : ''}`}>{event.tag}</span>
                <strong>{event.title}</strong>
                <span><Icon name="pin" size={14} /> {event.location}</span>
                <span><Icon name="clock" size={14} /> {event.time}</span>
              </span>
            </button>
          ))}
        </section>
        <section className="scripture-card">
          <div className="scripture-topline"><span>DAILY SCRIPTURE</span><span className="scripture-sparkle">✦</span></div>
          <div className="scripture-quote-mark">“</div>
          <blockquote>{dashboard.scripture.text}</blockquote>
          <p>{dashboard.scripture.reference} <span>·</span> {dashboard.scripture.translation}</p>
          <button onClick={() => onNavigate('Bible')}>Read in Bible</button>
          <div className="scripture-decoration" aria-hidden="true" />
        </section>
      </div>
      <footer className="page-footer">Made for the Daystar family <span>·</span> RCCG Daystar Parish</footer>
    </div>
  )
}
