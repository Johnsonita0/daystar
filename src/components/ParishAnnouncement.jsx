import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchPublishedContent } from '../services/api.js'

export default function ParishAnnouncement({ onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['parish_content'])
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
  }, [realtimeRefresh, reloadToken])

  const announcementSummary = announcement?.body
    ? `${announcement.body.slice(0, 180)}${announcement.body.length > 180 ? '…' : ''}`
    : 'New parish announcements will appear here.'
  const announcementImage = announcement?.media_type === 'image' ? announcement.media_url : ''

  return (
    <section className={`announcement-card${announcementImage ? ' announcement-card-with-image' : ''}`}>
      {announcementImage && <img className="announcement-background-image" src={announcementImage} alt="" />}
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
