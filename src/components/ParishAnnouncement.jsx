import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchPublishedContent } from '../services/api.js'

export default function ParishAnnouncement({ onNavigate }) {
  const [announcement, setAnnouncement] = useState(null)
  const [announcementError, setAnnouncementError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([{ key: 'announcement-error', message: announcementError }])

  useEffect(() => {
    const controller = new AbortController()
    setAnnouncementError('')
    fetchPublishedContent('announcement', { signal: controller.signal })
      .then((items) => setAnnouncement(items[0] || null))
      .catch((error) => {
        if (error.name !== 'AbortError') setAnnouncementError(error.message)
      })
    return () => controller.abort()
  }, [reloadToken])

  const announcementSummary = announcement?.body
    ? `${announcement.body.slice(0, 180)}${announcement.body.length > 180 ? '…' : ''}`
    : 'New parish announcements will appear here.'

  return (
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
          ? setReloadToken((token) => token + 1)
          : onNavigate('Announcements')}
      >
        {announcementError ? 'Try again' : 'Read update'}
      </button>
      <div className="announcement-decoration" aria-hidden="true">✦</div>
    </section>
  )
}
