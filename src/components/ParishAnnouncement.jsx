import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { useLiveStreamPlayer } from './LiveStreamPlayer.jsx'
import { fetchLiveStream, fetchPublishedContent } from '../services/api.js'
import { withCulturalCarolAnnouncement } from '../data/featuredAnnouncement.js'

export default function ParishAnnouncement({ onNavigate, returnPage = 'Home' }) {
  const realtimeRefresh = useAppDataRefresh(['parish_content', 'live_stream_settings'])
  const [announcements, setAnnouncements] = useState(() => withCulturalCarolAnnouncement([]))
  const [activeIndex, setActiveIndex] = useState(0)
  const [liveStream, setLiveStream] = useState(null)
  const [announcementError, setAnnouncementError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const { minimizeStream, isStreamMinimized, restoreStream } = useLiveStreamPlayer()
  useToastMessages([{ key: 'announcement-error', message: announcementError }])

  useEffect(() => {
    const controller = new AbortController()
    setAnnouncementError('')
    fetchPublishedContent('announcement', { signal: controller.signal })
      .then((items) => {
        setAnnouncements(withCulturalCarolAnnouncement(items))
        setActiveIndex(0)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setAnnouncementError(error.message)
      })
    return () => controller.abort()
  }, [realtimeRefresh, reloadToken])

  useEffect(() => {
    if (announcements.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % announcements.length)
    }, 6700)
    return () => window.clearInterval(timer)
  }, [announcements.length])

  useEffect(() => {
    const controller = new AbortController()
    fetchLiveStream({ signal: controller.signal })
      .then(setLiveStream)
      .catch((error) => {
        if (error.name !== 'AbortError') setLiveStream(null)
      })
    return () => controller.abort()
  }, [realtimeRefresh])

  const announcement = announcements.length
    ? announcements[activeIndex % announcements.length]
    : null
  const announcementSummary = announcement?.body
    ? `${announcement.body.slice(0, 180)}${announcement.body.length > 180 ? '…' : ''}`
    : 'New parish announcements will appear here.'
  const announcementImage = announcement?.media_type === 'image' ? announcement.media_url : ''

  return (
    <section className={`announcement-card${announcementImage ? ' announcement-card-with-image' : ''}${liveStream?.isLive ? ' announcement-card-live' : ''}`}>
      {announcementImage && (
        <img
          key={announcement.id || announcement.title}
          className="announcement-background-image"
          src={announcementImage}
          alt=""
        />
      )}
      <div className="announcement-notice">
        <div className="announcement-icon"><Icon name="announcements" size={22} /></div>
        <div className="announcement-copy" key={announcement?.id || announcement?.title || 'empty-announcement'}>
          <span className="eyebrow">PARISH NOTICE <span className="notice-dot" /></span>
          <h2>{announcement?.title || (announcementError ? 'Announcements are unavailable' : 'No new announcements')}</h2>
          <p>{announcement?.body ? announcementSummary : announcementError ? 'Parish updates are temporarily unavailable.' : announcementSummary}</p>
        </div>
        <div className="announcement-actions">
          <button
            className="announcement-link"
            onClick={() => announcementError
              ? setReloadToken((token) => token + 1)
              : onNavigate('Announcements')}
          >
            {announcementError ? 'Try again' : 'Read update'}
          </button>
          {announcements.length > 1 && (
            <div className="announcement-controls" role="group" aria-label="Parish announcements">
              <button
                type="button"
                aria-label="Previous announcement"
                onClick={() => setActiveIndex((index) => (index - 1 + announcements.length) % announcements.length)}
              >‹</button>
              <span>{(activeIndex % announcements.length) + 1} of {announcements.length}</span>
              <button
                type="button"
                aria-label="Next announcement"
                onClick={() => setActiveIndex((index) => (index + 1) % announcements.length)}
              >›</button>
            </div>
          )}
        </div>
      </div>
      {liveStream?.isLive && (
        <div className="announcement-stream">
          <div className="announcement-stream-heading">
            <span>LIVE NOW</span>
            <strong>{liveStream.title}</strong>
            {liveStream.embedUrl && !isStreamMinimized(liveStream) && (
              <button type="button" onClick={() => minimizeStream(liveStream, returnPage)} aria-label="Minimize live stream" title="Minimize live stream">
                <Icon name="minimize" size={17} />
              </button>
            )}
          </div>
          {liveStream.embedUrl ? (
            isStreamMinimized(liveStream) ? (
              <button className="announcement-stream-minimized" type="button" onClick={restoreStream}>
                Stream continues in the floating player. Restore here.
              </button>
            ) : (
              <div className="announcement-stream-frame">
                <iframe
                  title={liveStream.title}
                  src={liveStream.embedUrl}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            )
          ) : (
            <a className="announcement-stream-link" href={liveStream.streamUrl} target="_blank" rel="noopener noreferrer">
              Open {liveStream.platform} stream
            </a>
          )}
        </div>
      )}
      <div className="announcement-decoration" aria-hidden="true">✦</div>
    </section>
  )
}
