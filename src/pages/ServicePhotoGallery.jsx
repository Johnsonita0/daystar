import { useEffect, useState } from 'react'
import FileDropzone from '../components/FileDropzone.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  createServicePhotoUploadUrl,
  fetchServicePhotos,
  publishServicePhoto,
  updateServicePhotoSaved,
  uploadSignedImage,
} from '../services/api.js'
import '../styles/photo-gallery.css'

const imageAccept = 'image/jpeg,image/png,image/webp'
const maxImageBytes = 10 * 1024 * 1024

function formatServiceDate(value) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(`${value}T00:00:00`))
}

export default function ServicePhotoGallery({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh([
    'service_photos',
    'member_saved_service_photos',
    'department_memberships',
  ])
  const [photos, setPhotos] = useState([])
  const [canPost, setCanPost] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyPhoto, setBusyPhoto] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [servicePhoto, setServicePhoto] = useState(null)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchServicePhotos(accessToken, { signal: controller.signal })
      .then((result) => {
        setPhotos(result.photos)
        setCanPost(result.canPost)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  async function postServicePhoto(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const file = servicePhoto
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      if (!(file instanceof File) || !file.size) throw new Error('Choose a service photo.')
      if (file.size > maxImageBytes) throw new Error('Service photos must be 10 MB or smaller.')
      const upload = await createServicePhotoUploadUrl(file, accessToken)
      await uploadSignedImage(upload, file)
      await publishServicePhoto({
        objectPath: upload.objectPath,
        mimeType: upload.mimeType,
        caption: form.get('caption'),
        serviceDate: form.get('serviceDate'),
      }, accessToken)
      formElement.reset()
      setServicePhoto(null)
      setNotice('Service photo published for the parish.')
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleSaved(photo) {
    setBusyPhoto(photo.id)
    setActionError('')
    setNotice('')
    try {
      await updateServicePhotoSaved(photo.id, photo.isSaved, accessToken)
      setPhotos((current) => current.map((item) => item.id === photo.id
        ? { ...item, isSaved: !photo.isSaved }
        : item))
      setNotice(photo.isSaved ? 'Photo removed from your dashboard.' : 'Photo saved to your dashboard gallery.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyPhoto('')
    }
  }

  return (
    <section className="photo-gallery-page">
      <header className="admin-feature-header">
        <div><span className="eyebrow">DAYSTAR IN PICTURES</span><h1>Photo gallery</h1><p>Browse photos from parish services and save favorites to your dashboard.</p></div>
        <span className="admin-feature-count">{photos.length} photos</span>
      </header>

      {canPost && (
        <form className="admin-form-card service-photo-upload-form" onSubmit={postServicePhoto}>
          <h2>Post service photos</h2>
          <p className="admin-muted">Media department members can share JPEG, PNG, or WebP photos up to 10 MB.</p>
          <label className="admin-field">
            <span>Service date</span>
            <input name="serviceDate" type="date" required />
          </label>
          <label className="admin-field">
            <span>Photo caption</span>
            <input name="caption" required minLength={2} maxLength={300} placeholder="e.g. Sunday worship — 10 March" />
          </label>
          <div className="admin-field">
            <span>Photo</span>
            <FileDropzone
              file={servicePhoto}
              onChange={setServicePhoto}
              accept={imageAccept}
              label="service photo"
              invalidMessage="Choose a JPEG, PNG, or WebP image."
              disabled={busy}
            />
          </div>
          <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Publishing…' : 'Publish photo'}</button>
        </form>
      )}
      {!canPost && !loading && (
        <p className="admin-muted photo-gallery-hint">Service photos are published by members of the Media department.</p>
      )}
      {loadError && <button className="text-link" onClick={() => setReloadToken((token) => token + 1)} type="button">Retry loading service photos</button>}
      {loading && <p className="dashboard-loading" role="status">Loading service photos…</p>}
      {!loading && !loadError && photos.length === 0 && (
        <IllustratedEmptyState
          icon="community"
          title="No service photos yet"
          description="Photos shared by the Media department will appear here."
        />
      )}
      <div className="service-photo-grid">
        {photos.map((photo) => (
          <article className="service-photo-card" key={photo.id}>
            <a href={photo.photoUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open photo: ${photo.caption}`}>
              <img src={photo.photoUrl} alt={photo.caption} loading="lazy" />
            </a>
            <div className="service-photo-card-copy">
              <time>{formatServiceDate(photo.serviceDate)}</time>
              <h2>{photo.caption}</h2>
              <button
                className={`button ${photo.isSaved ? 'button-primary' : 'button-outline'}`}
                disabled={busyPhoto === photo.id}
                onClick={() => toggleSaved(photo)}
                type="button"
              >
                {busyPhoto === photo.id ? 'Saving…' : photo.isSaved ? 'Saved to dashboard' : 'Save to my dashboard'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
