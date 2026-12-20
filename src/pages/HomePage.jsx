import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import AdsBoard from '../components/AdsBoard.jsx'
import BirthdayGreeting from '../components/BirthdayGreeting.jsx'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import RecentBirthdayComments from '../components/RecentBirthdayComments.jsx'
import ParishAnnouncement from '../components/ParishAnnouncement.jsx'
import SavedPhotoCarousel from '../components/SavedPhotoCarousel.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchDashboard } from '../services/api.js'
import { getWhatsAppUrl } from '../utils/phone.js'
import '../styles/ads-board.css'

function SectionHeading({ title, action, onClick }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {action && <button className="text-link" onClick={onClick}>{action}</button>}
    </div>
  )
}

function getCallLink(phone) {
  const number = typeof phone === 'string' ? phone.trim().replace(/[^\d+*#,;]/g, '') : ''
  const digits = number.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15 ? `tel:${number}` : ''
}

function PastoralContactModal({ contact, onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const whatsappLink = getWhatsAppUrl(contact.phone, `Hello ${contact.name}, I need pastoral assistance.`)
  const callLink = getCallLink(contact.phone)

  return (
    <div className="pastoral-contact-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="pastoral-contact-modal" role="dialog" aria-modal="true" aria-labelledby="pastoral-contact-title">
        <button className="pastoral-contact-close" type="button" aria-label="Close pastoral contact options" onClick={onClose} autoFocus>×</button>
        <span className="eyebrow">PASTORAL CARE</span>
        <h2 id="pastoral-contact-title">{contact.title}</h2>
        <p>{contact.name}</p>
        <strong className="pastoral-contact-number">{contact.phone || 'Phone number unavailable'}</strong>
        <div className="pastoral-contact-actions">
          {whatsappLink ? (
            <a className="button button-whatsapp" href={whatsappLink} target="_blank" rel="noopener noreferrer">
              <Icon name="community" size={18} /> WhatsApp
            </a>
          ) : <button className="button button-whatsapp" type="button" disabled>WhatsApp unavailable</button>}
          {callLink ? (
            <a className="button button-outline" href={callLink}>Call</a>
          ) : <button className="button button-outline" type="button" disabled>Call unavailable</button>}
        </div>
      </section>
    </div>
  )
}

export default function HomePage({
  user,
  accessToken,
  onNavigate,
  onOpenBirthdayDiscussion,
  menuItems,
}) {
  const realtimeRefresh = useAppDataRefresh()
  const [dashboard, setDashboard] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedPastoralContact, setSelectedPastoralContact] = useState(null)
  useToastMessages([
    { key: 'dashboard-error', message: loadError },
  ])
  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    fetchDashboard({ signal: controller.signal })
      .then(setDashboard)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
    return () => controller.abort()
  }, [realtimeRefresh, reloadToken])

  if (loadError) {
    return (
      <div className="dashboard">
        <AdsBoard onNavigate={onNavigate} />
        <section className="dashboard-error">
          <h1>We couldn’t load your parish dashboard</h1>
          <button className="button button-primary" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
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
      <ParishAnnouncement onNavigate={onNavigate} returnPage="Home" />

      <section className="member-dashboard-quick-grid" aria-label="Member quick actions">
        <button type="button" onClick={() => onNavigate('Sermons')}><span className="member-dashboard-action-icon"><Icon name="bible" size={20} /></span><strong>Sermons</strong></button>
        <button type="button" onClick={() => onNavigate('Events')}><span className="member-dashboard-action-icon"><Icon name="events" size={20} /></span><strong>Events</strong></button>
        <button type="button" onClick={() => onNavigate('Offering')}><span className="member-dashboard-action-icon"><Icon name="offering" size={20} /></span><strong>Giving</strong></button>
        <button type="button" onClick={() => onNavigate('Prayer Requests')}><span className="member-dashboard-action-icon member-dashboard-action-icon-gold"><Icon name="community" size={20} /></span><strong>Prayer<br />Requests</strong></button>
        <button type="button" onClick={() => onNavigate('Bible')}><span className="member-dashboard-action-icon"><Icon name="bible" size={20} /></span><strong>Bible</strong></button>
        <button type="button" onClick={() => onNavigate('Community')}><span className="member-dashboard-action-icon"><Icon name="community" size={20} /></span><strong>Groups</strong></button>
        <button type="button" onClick={() => onNavigate('My Profile')}><span className="member-dashboard-action-icon"><Icon name="profile" size={20} /></span><strong>Attendance</strong></button>
        <button type="button" onClick={() => onNavigate('My Profile')}><span className="member-dashboard-action-icon"><Icon name="profile" size={20} /></span><strong>My Profile</strong></button>
        <section className="member-dashboard-pastoral-card" aria-label="Pastoral contacts">
          <div>
            <span className="eyebrow">PASTORAL CARE</span>
            <strong>Need emergency help?</strong>
          </div>
          {(dashboard.pastoralContacts || []).map((contact) => (
            <button type="button" key={contact.key} onClick={() => setSelectedPastoralContact(contact)}>
              <span>{contact.title}</span>
              <strong>{contact.phone || 'Number unavailable'}</strong>
            </button>
          ))}
        </section>
      </section>

      <BirthdayGreeting user={user} destination="Home" />
      <RecentBirthdayComments
        accessToken={accessToken}
        onOpenCelebrant={onOpenBirthdayDiscussion}
        maxAgeDays={4}
      />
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
          <TodayBirthdayCelebrations
            accessToken={accessToken}
            onOpenCelebrant={() => onNavigate('Community')}
            communityMode
          />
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
      {selectedPastoralContact && (
        <PastoralContactModal
          contact={selectedPastoralContact}
          onClose={() => setSelectedPastoralContact(null)}
        />
      )}
    </div>
  )
}
