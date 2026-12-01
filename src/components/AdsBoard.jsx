import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchAdvertisements } from '../services/api.js'
import '../styles/ads-board.css'

const adBackgrounds = [
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=80',
]

export default function AdsBoard({ onNavigate }) {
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
  }, [reloadToken])

  useEffect(() => {
    if (advertisements.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % advertisements.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [advertisements.length])

  const activeAdvertisement = advertisements[activeIndex % Math.max(advertisements.length, 1)]

  return (
    <section className="ads-board" aria-label="Daystar advertisements">
      {loadError ? (
        <div className="ads-board-empty">
          <p>Advertisements are temporarily unavailable.</p>
          <button className="text-link" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      ) : activeAdvertisement ? (
        <article
          className="ads-board-slide"
          key={activeAdvertisement.id}
          style={{ '--ad-background': `url("${adBackgrounds[activeIndex % adBackgrounds.length]}")` }}
        >
          <div className="ads-board-slide-copy">
            <span className="ads-board-eyebrow">DAYSTAR ADS BOARD <i /> {activeAdvertisement.category || 'PARISH BUSINESS'}</span>
            <h2>{activeAdvertisement.title}</h2>
            <p>{activeAdvertisement.description}</p>
            {activeAdvertisement.link ? (
              <a className="ads-board-cta" href={activeAdvertisement.link} target="_blank" rel="noopener noreferrer">Explore</a>
            ) : (
              <button className="ads-board-cta" onClick={() => onNavigate('Business Board')}>Explore</button>
            )}
          </div>
          <span className="ads-board-label">ADVERTISEMENT</span>
          {advertisements.length > 1 && (
            <div className="ads-board-controls" role="group" aria-label="Advertisement slides">
              <button
                type="button"
                aria-label="Previous advertisement"
                onClick={() => setActiveIndex((index) => (index - 1 + advertisements.length) % advertisements.length)}
              >‹</button>
              <span>{activeIndex + 1} of {advertisements.length}</span>
              <button
                type="button"
                aria-label="Next advertisement"
                onClick={() => setActiveIndex((index) => (index + 1) % advertisements.length)}
              >›</button>
            </div>
          )}
        </article>
      ) : (
        <div className="ads-board-empty">
          <div>
            <span className="ads-board-eyebrow">DAYSTAR ADS BOARD</span>
            <h2>For the Daystar family</h2>
          </div>
          <p>No approved adverts are available right now.</p>
        </div>
      )}
    </section>
  )
}
