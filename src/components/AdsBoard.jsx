import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import { fetchAdvertisements } from '../services/api.js'
import '../styles/ads-board.css'

export default function AdsBoard({ onNavigate }) {
  const [advertisements, setAdvertisements] = useState([])
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([{ key: 'load-error', message: loadError }])

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    fetchAdvertisements({ signal: controller.signal })
      .then(setAdvertisements)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
    return () => controller.abort()
  }, [reloadToken])

  return (
    <section className="ads-board" aria-label="Daystar advertisements">
      <header className="ads-board-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> DAYSTAR ADS BOARD</span>
          <h2>For the Daystar family</h2>
        </div>
        <span className="ads-board-label">ADVERTISEMENT</span>
      </header>

      {loadError ? (
        <div className="ads-board-empty">
          <p>Advertisements are temporarily unavailable.</p>
          <button className="text-link" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
        </div>
      ) : advertisements.length ? (
        <div className="ads-board-list">
          {advertisements.map((advertisement) => (
            <article className="ad-card" key={advertisement.id}>
              <span className="ad-card-category">{advertisement.category || 'Parish business'}</span>
              <h3>{advertisement.title}</h3>
              <p>{advertisement.description}</p>
              {advertisement.link ? (
                <a className="ad-card-link" href={advertisement.link} target="_blank" rel="noopener noreferrer">Explore</a>
              ) : (
                <button className="ad-card-link" onClick={() => onNavigate('Business Board')}>Explore</button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="ads-board-empty">
          <p>No approved adverts are available right now.</p>
        </div>
      )}
    </section>
  )
}
