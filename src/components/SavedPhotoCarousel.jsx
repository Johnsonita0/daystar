import { useEffect, useState } from 'react'
import useToastMessages from '../hooks/useToastMessages.js'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchSavedServicePhotos } from '../services/api.js'
import '../styles/photo-gallery.css'

export default function SavedPhotoCarousel({ accessToken, onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['member_saved_service_photos', 'service_photos'])
  const [photos, setPhotos] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [activeIndex, setActiveIndex] = useState(0)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([{ key: 'load-error', message: error }])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchSavedServicePhotos(accessToken, { signal: controller.signal })
      .then(setPhotos)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  useEffect(() => {
    if (photos.length < 2) return undefined
    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % photos.length)
    }, 5000)
    return () => window.clearInterval(intervalId)
  }, [photos.length])

  const activePhoto = photos[activeIndex % Math.max(photos.length, 1)]

  return (
    <section className="saved-photos-section">
      <header className="section-heading">
        <h2>Your saved service photos</h2>
        <button className="text-link" onClick={() => onNavigate('Photo Gallery')} type="button">Browse gallery</button>
      </header>
      {error ? (
        <div className="saved-photos-empty">
          <p>Your saved photos are temporarily unavailable.</p>
          <button className="text-link" onClick={() => setReloadToken((token) => token + 1)} type="button">Try again</button>
        </div>
      ) : loading ? (
        <p className="dashboard-loading" role="status">Loading your saved photos…</p>
      ) : activePhoto ? (
        <div className="saved-photo-carousel">
          <img src={activePhoto.photoUrl} alt={activePhoto.caption} />
          <div className="saved-photo-caption">
            <time>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(`${activePhoto.serviceDate}T00:00:00`))}</time>
            <h3>{activePhoto.caption}</h3>
          </div>
          {photos.length > 1 && (
            <div className="saved-photo-controls">
              <button
                type="button"
                aria-label="Previous saved photo"
                onClick={() => setActiveIndex((index) => (index - 1 + photos.length) % photos.length)}
              >‹</button>
              <span>{activeIndex + 1} / {photos.length}</span>
              <button
                type="button"
                aria-label="Next saved photo"
                onClick={() => setActiveIndex((index) => (index + 1) % photos.length)}
              >›</button>
            </div>
          )}
        </div>
      ) : (
        <div className="saved-photos-empty">
          <p>Save service photos from the gallery and they’ll appear here.</p>
          <button className="button button-outline" onClick={() => onNavigate('Photo Gallery')} type="button">Explore service photos</button>
        </div>
      )}
    </section>
  )
}
