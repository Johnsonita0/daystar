import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchAdvertisements } from '../services/api.js'
import { culturalCarolAnnouncement } from '../data/featuredAnnouncement.js'
import '../styles/ads-board.css'

const adBackgrounds = [
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=80',
]

const systemAdBackgrounds = [
  'https://images.unsplash.com/photo-1573164574511-73c773193279?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1655720357872-ce227e4164ba?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1573167101669-476636b96cea?auto=format&fit=crop&w=1400&q=80',
]

const systemAdvertisements = [
  {
    id: 'system-advertise',
    title: 'Advertise your business here',
    description: 'Reach the Daystar family. Submit your business details for parish review.',
  },
  {
    id: 'system-share',
    title: 'Share what your business offers',
    description: 'Help members discover trusted products and services in our community.',
  },
  {
    id: 'system-grow',
    title: 'Grow with the Daystar community',
    description: 'Request an advert and our parish team will review it before it goes live.',
  },
]

const culturalCarolAdvertisement = {
  id: 'cultural-carol-2026-ad',
  title: culturalCarolAnnouncement.title,
  description: 'Join us for music, dance, drama, culture and the Word on Sunday, 20 December at 9:00 AM.',
  category: 'UPCOMING PROGRAMME',
  image: culturalCarolAnnouncement.media_url,
  isProgramme: true,
}

export default function AdsBoard({ onNavigate, isAdmin = false }) {
  const realtimeRefresh = useAppDataRefresh(['parish_ads'])
  const [advertisements, setAdvertisements] = useState([])
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  useToastMessages([{ key: 'load-error', message: loadError }])

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    fetchAdvertisements({ signal: controller.signal })
      .then((items) => {
        setAdvertisements(items)
        setActiveIndex(0)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
    return () => controller.abort()
  }, [realtimeRefresh, reloadToken])

  const slides = [culturalCarolAdvertisement, ...(advertisements.length ? advertisements : systemAdvertisements)]
  const showingSystemAds = advertisements.length === 0

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length)
    }, 6700)
    return () => window.clearInterval(timer)
  }, [slides.length, showingSystemAds])

  const activeAdvertisement = slides[activeIndex % slides.length]
  const backgrounds = showingSystemAds ? systemAdBackgrounds : adBackgrounds
  const backgroundIndex = (activeIndex - 1 + backgrounds.length) % backgrounds.length

  return (
    <section className="ads-board" aria-label="Daystar advertisements">
      {activeAdvertisement ? (
        <article
          className="ads-board-slide"
          key={activeAdvertisement.id}
          style={{ '--ad-background': `url("${activeAdvertisement.image || backgrounds[backgroundIndex]}")` }}
        >
          <div className="ads-board-slide-copy">
            <span className="ads-board-eyebrow">
              {activeAdvertisement.isProgramme ? 'DAYSTAR COMMUNITY' : showingSystemAds ? 'DAYSTAR COMMUNITY' : 'DAYSTAR ADS BOARD'}
              {activeAdvertisement.category && <> <i /> {activeAdvertisement.category}</>}
            </span>
            <h2>{activeAdvertisement.title}</h2>
            <p>{activeAdvertisement.description}</p>
            {activeAdvertisement.isProgramme ? (
              <button className="ads-board-cta" onClick={() => onNavigate('Announcements')}>Read announcement</button>
            ) : showingSystemAds ? (
              <div className="ads-board-actions">
                <button
                  className="ads-board-cta"
                  onClick={() => isAdmin
                    ? onNavigate('Business Ads')
                    : onNavigate('Business Board', { openRequestForm: true })}
                >
                  {isAdmin ? 'Review adverts' : 'Request an advert'}
                </button>
                {loadError && (
                  <button
                    className="ads-board-retry"
                    onClick={() => setReloadToken((token) => token + 1)}
                  >
                    Retry ads
                  </button>
                )}
              </div>
            ) : activeAdvertisement.link ? (
              <a className="ads-board-cta" href={activeAdvertisement.link} target="_blank" rel="noopener noreferrer">Explore</a>
            ) : (
              <button className="ads-board-cta" onClick={() => onNavigate('Business Board')}>Explore</button>
            )}
          </div>
          <span className="ads-board-label">{activeAdvertisement.isProgramme ? 'UPCOMING PROGRAMME' : showingSystemAds ? 'SHARE YOUR BUSINESS' : 'ADVERTISEMENT'}</span>
          {slides.length > 1 && (
            <div className="ads-board-controls" role="group" aria-label="Advertisement slides">
              <button
                type="button"
                aria-label="Previous advertisement"
                onClick={() => setActiveIndex((index) => (index - 1 + slides.length) % slides.length)}
              >‹</button>
              <span>{activeIndex + 1} of {slides.length}</span>
              <button
                type="button"
                aria-label="Next advertisement"
                onClick={() => setActiveIndex((index) => (index + 1) % slides.length)}
              >›</button>
            </div>
          )}
        </article>
      ) : null}
    </section>
  )
}
