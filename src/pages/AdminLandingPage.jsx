import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import { defaultLandingContent, removePastCulturalCarol } from '../data/landingDefaults.js'
import {
  createLandingMediaUploadUrl,
  fetchAdminLandingContent,
  saveAdminLandingContent,
  uploadSignedImage,
} from '../services/api.js'
import '../styles/admin-management.css'

function cloneContent(value) {
  return JSON.parse(JSON.stringify(value))
}

function Field({ label, value, onChange, multiline = false, maxLength }) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {multiline ? (
        <textarea value={value || ''} maxLength={maxLength} rows={3} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input value={value || ''} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
      )}
    </label>
  )
}

export default function AdminLandingPage({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['landing_page_content'])
  const [content, setContent] = useState(() => cloneContent(defaultLandingContent))
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchAdminLandingContent(accessToken, { signal: controller.signal })
      .then((savedContent) => setContent(removePastCulturalCarol(savedContent) || cloneContent(defaultLandingContent)))
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  function update(path, value) {
    setContent((current) => {
      const next = cloneContent(current)
      let target = next
      for (const key of path.slice(0, -1)) target = target[key]
      target[path[path.length - 1]] = value
      return next
    })
  }

  async function uploadImage(event, path) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const upload = await createLandingMediaUploadUrl(file, accessToken)
      await uploadSignedImage(upload, file)
      update(path, upload.publicUrl)
      setNotice('Image uploaded. Save the landing page to publish it.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      input.value = ''
      setBusy(false)
    }
  }

  async function saveContent(event) {
    event.preventDefault()
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const savedContent = await saveAdminLandingContent(content, accessToken)
      setContent(savedContent)
      setNotice('Landing page content saved and published.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  function photoFields(photo, photoPath, title) {
    return (
      <details className="landing-editor-item" key={title}>
        <summary>{title}: {photo.title}</summary>
        <div className="admin-form-grid">
          <Field label="Title" value={photo.title} maxLength={100} onChange={(value) => update([...photoPath, 'title'], value)} />
          <Field label="Category tag" value={photo.category} maxLength={60} onChange={(value) => update([...photoPath, 'category'], value)} />
          <Field label="Reflection text" value={photo.text} maxLength={600} multiline onChange={(value) => update([...photoPath, 'text'], value)} />
          <Field label="Full description" value={photo.description} maxLength={1200} multiline onChange={(value) => update([...photoPath, 'description'], value)} />
          <Field label="Scripture reference" value={photo.reference} maxLength={120} onChange={(value) => update([...photoPath, 'reference'], value)} />
          <Field label="Image description (alt text)" value={photo.imageAlt} maxLength={250} onChange={(value) => update([...photoPath, 'imageAlt'], value)} />
          <Field label="Image URL or Unsplash photo ID" value={photo.image} maxLength={1000} onChange={(value) => update([...photoPath, 'image'], value)} />
          <label className="admin-field">
            <span>Upload image (JPEG, PNG, WebP; up to 10 MB)</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => uploadImage(event, [...photoPath, 'image'])} />
          </label>
        </div>
      </details>
    )
  }

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PUBLIC PARISH WEBSITE</span>
          <h1>Landing page content</h1>
          <p>Update the hero slides, section copy, ministry cards, gallery photos, visit details and closing message.</p>
        </div>
      </header>
      {loading && <p className="dashboard-loading" role="status">Loading landing page content…</p>}
      {loadError && <div className="admin-retry-row"><button className="text-link" type="button" onClick={() => setReloadToken((token) => token + 1)}>Retry loading content</button></div>}
      {!loading && !loadError && (
        <form className="landing-editor" onSubmit={saveContent}>
          <section className="admin-form-card">
            <h2>Hero slides</h2>
            <p className="admin-muted">Hero slides rotate on the public landing page.</p>
            {content.heroSlides.map((photo, index) => photoFields(photo, ['heroSlides', index], `Hero slide ${index + 1}`))}
          </section>

          <section className="admin-form-card">
            <h2>About Daystar</h2>
            <div className="admin-form-grid">
              <Field label="Section label" value={content.about.label} maxLength={80} onChange={(value) => update(['about', 'label'], value)} />
              <Field label="Heading" value={content.about.heading} maxLength={180} onChange={(value) => update(['about', 'heading'], value)} />
              <Field label="Welcome message" value={content.about.body} maxLength={1200} multiline onChange={(value) => update(['about', 'body'], value)} />
              <Field label="Button label" value={content.about.cta} maxLength={80} onChange={(value) => update(['about', 'cta'], value)} />
            </div>
          </section>

          <section className="admin-form-card">
            <h2>Ministries and community</h2>
            <div className="admin-form-grid">
              <Field label="Section label" value={content.ministries.label} maxLength={80} onChange={(value) => update(['ministries', 'label'], value)} />
              <Field label="Heading" value={content.ministries.heading} maxLength={180} onChange={(value) => update(['ministries', 'heading'], value)} />
              <Field label="Section introduction" value={content.ministries.description} maxLength={600} multiline onChange={(value) => update(['ministries', 'description'], value)} />
            </div>
            {content.ministries.items.map((ministry, index) => (
              <div className="landing-editor-item" key={ministry.label}>
                <h3>{ministry.label}</h3>
                <div className="admin-form-grid">
                  <Field label="Card label" value={ministry.label} maxLength={60} onChange={(value) => update(['ministries', 'items', index, 'label'], value)} />
                  <Field label="Card title" value={ministry.title} maxLength={100} onChange={(value) => update(['ministries', 'items', index, 'title'], value)} />
                  <Field label="Description" value={ministry.description} maxLength={600} multiline onChange={(value) => update(['ministries', 'items', index, 'description'], value)} />
                  <Field label="Button label" value={ministry.linkLabel} maxLength={80} onChange={(value) => update(['ministries', 'items', index, 'linkLabel'], value)} />
                </div>
              </div>
            ))}
          </section>

          <section className="admin-form-card">
            <h2>Photo gallery</h2>
            <div className="admin-form-grid">
              <Field label="Section label" value={content.gallery.label} maxLength={80} onChange={(value) => update(['gallery', 'label'], value)} />
              <Field label="Heading" value={content.gallery.heading} maxLength={180} onChange={(value) => update(['gallery', 'heading'], value)} />
              <Field label="Gallery note" value={content.gallery.note} maxLength={300} onChange={(value) => update(['gallery', 'note'], value)} />
            </div>
            {content.gallery.photos.map((photo, index) => photoFields(photo, ['gallery', 'photos', index], `Gallery photo ${index + 1}`))}
          </section>

          <section className="admin-form-card">
            <h2>Plan a visit</h2>
            <div className="admin-form-grid">
              <Field label="Section label" value={content.visit.label} maxLength={80} onChange={(value) => update(['visit', 'label'], value)} />
              <Field label="Heading" value={content.visit.heading} maxLength={180} onChange={(value) => update(['visit', 'heading'], value)} />
              <Field label="Introduction" value={content.visit.body} maxLength={1200} multiline onChange={(value) => update(['visit', 'body'], value)} />
              <Field label="Service label" value={content.visit.serviceLabel} maxLength={100} onChange={(value) => update(['visit', 'serviceLabel'], value)} />
              <Field label="Service day and time" value={content.visit.serviceTime} maxLength={100} onChange={(value) => update(['visit', 'serviceTime'], value)} />
              <Field label="Form button label" value={content.visit.cta} maxLength={80} onChange={(value) => update(['visit', 'cta'], value)} />
              <Field label="Contact note" value={content.visit.note} maxLength={300} onChange={(value) => update(['visit', 'note'], value)} />
              <Field label="Image URL or Unsplash photo ID" value={content.visit.image} maxLength={1000} onChange={(value) => update(['visit', 'image'], value)} />
              <Field label="Image description (alt text)" value={content.visit.imageAlt} maxLength={250} onChange={(value) => update(['visit', 'imageAlt'], value)} />
              <Field label="Image overlay label" value={content.visit.imageLabel} maxLength={80} onChange={(value) => update(['visit', 'imageLabel'], value)} />
              <label className="admin-field">
                <span>Upload visit image (JPEG, PNG, WebP; up to 10 MB)</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => uploadImage(event, ['visit', 'image'])} />
              </label>
            </div>
          </section>

          <section className="admin-form-card">
            <h2>Closing message and footer</h2>
            <div className="admin-form-grid">
              <Field label="Closing section label" value={content.finalCta.eyebrow} maxLength={80} onChange={(value) => update(['finalCta', 'eyebrow'], value)} />
              <Field label="Closing heading" value={content.finalCta.heading} maxLength={140} onChange={(value) => update(['finalCta', 'heading'], value)} />
              <Field label="Closing message" value={content.finalCta.body} maxLength={300} onChange={(value) => update(['finalCta', 'body'], value)} />
              <Field label="Closing button label" value={content.finalCta.buttonLabel} maxLength={80} onChange={(value) => update(['finalCta', 'buttonLabel'], value)} />
              <Field label="Footer brand label" value={content.footer.brandLabel} maxLength={80} onChange={(value) => update(['footer', 'brandLabel'], value)} />
              <Field label="Footer tagline" value={content.footer.tagline} maxLength={120} onChange={(value) => update(['footer', 'tagline'], value)} />
            </div>
          </section>

          <div className="landing-editor-save">
            {actionError && <p className="admin-message admin-message-error" role="alert">{actionError}</p>}
            {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
            <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save and publish landing page'}</button>
          </div>
        </form>
      )}
    </section>
  )
}
