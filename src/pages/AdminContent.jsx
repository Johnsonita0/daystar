import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import FileDropzone from '../components/FileDropzone.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  createAdminContent,
  createLandingMediaUploadUrl,
  createSermonUploadUrl,
  deleteAdminContent,
  fetchAdminContent,
  uploadSignedImage,
  updateAdminContent,
  updateAdminContentStatus,
} from '../services/api.js'
import '../styles/admin-management.css'

const types = [
  { value: 'sermon', label: 'Sermon' },
  { value: 'sunday_school', label: 'Sunday school lesson' },
  { value: 'devotional', label: 'Daily devotional' },
  { value: 'announcement', label: 'Announcement' },
]

const typeLabels = Object.fromEntries(types.map((item) => [item.value, item.label]))
const maxAnnouncementImageBytes = 10 * 1024 * 1024

function formatDate(value) {
  if (!value) return 'Not published'
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(value))
}

export default function AdminContent({ accessToken, section }) {
  const realtimeRefresh = useAppDataRefresh(['parish_content'])
  const [filter, setFilter] = useState(section === 'Announcements' ? 'announcement' : '')
  const [formType, setFormType] = useState(section === 'Announcements' ? 'announcement' : 'sermon')
  const [mediaType, setMediaType] = useState('audio')
  const [mediaSource, setMediaSource] = useState('supabase')
  const [mediaFile, setMediaFile] = useState(null)
  const [announcementImageFile, setAnnouncementImageFile] = useState(null)
  const [content, setContent] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const [editingPostId, setEditingPostId] = useState('')
  const [editImageFile, setEditImageFile] = useState(null)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchAdminContent(filter, accessToken, { signal: controller.signal })
      .then(setContent)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, filter, realtimeRefresh, reloadToken])

  async function createPost(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const content = {
        contentType: section === 'Announcements' ? 'announcement' : formType,
        title: form.get('title'),
        body: form.get('body'),
        scriptureReference: form.get('scriptureReference'),
        status: form.get('status'),
      }
      if (content.contentType === 'sermon') {
        const file = mediaFile
        if (mediaSource === 'supabase' && file instanceof File && file.size > 0) {
          if (file.size > 50 * 1024 * 1024) throw new Error('Sermon files must be 50 MB or smaller.')
          const upload = await createSermonUploadUrl(file, mediaType, accessToken)
          let uploadResponse
          try {
            uploadResponse = await fetch(upload.uploadUrl, {
              method: 'PUT',
              headers: {
                apikey: upload.publicApiKey,
                Authorization: `Bearer ${upload.publicApiKey}`,
                'Content-Type': upload.mediaMimeType,
                'x-upsert': 'false',
              },
              body: file,
            })
          } catch {
            throw new Error('The sermon file could not be uploaded. Check your connection and try again.')
          }
          if (!uploadResponse.ok) {
            throw new Error(`The sermon file upload failed (HTTP ${uploadResponse.status}).`)
          }
          Object.assign(content, {
            mediaSource: 'supabase',
            mediaType: upload.mediaType,
            mediaMimeType: upload.mediaMimeType,
            mediaPath: upload.mediaPath,
          })
        } else if (mediaSource === 'google_drive' && String(form.get('mediaUrl') || '').trim()) {
          Object.assign(content, {
            mediaSource: 'google_drive',
            mediaType,
            mediaUrl: form.get('mediaUrl'),
          })
        }
      }
      if (content.contentType === 'announcement' && announcementImageFile) {
        if (announcementImageFile.size > 10 * 1024 * 1024) {
          throw new Error('Announcement images must be 10 MB or smaller.')
        }
        const upload = await createLandingMediaUploadUrl(announcementImageFile, accessToken)
        await uploadSignedImage(upload, announcementImageFile)
        Object.assign(content, {
          mediaSource: 'supabase',
          mediaType: 'image',
          mediaPath: upload.mediaPath,
          mediaMimeType: upload.mimeType,
        })
      }
      await createAdminContent({
        ...content,
      }, accessToken)
      formElement.reset()
      if (section !== 'Announcements') setFormType(filter || 'sermon')
      setMediaSource('supabase')
      setMediaType('audio')
      setMediaFile(null)
      setAnnouncementImageFile(null)
      setNotice(form.get('status') === 'published' ? 'Content published in the parish app.' : 'Draft saved.')
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function changeStatus(post, status) {
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await updateAdminContentStatus(post.id, status, accessToken)
      setNotice(status === 'published' ? 'Content published.' : status === 'archived' ? 'Content archived.' : 'Draft saved.')
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function editPost(event, post) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const updated = {
        contentType: post.content_type,
        title: form.get('title'),
        body: form.get('body'),
        scriptureReference: form.get('scriptureReference'),
        status: form.get('status'),
      }
      if (editImageFile) {
        if (editImageFile.size > maxAnnouncementImageBytes) {
          throw new Error('Announcement images must be 10 MB or smaller.')
        }
        const upload = await createLandingMediaUploadUrl(editImageFile, accessToken)
        await uploadSignedImage(upload, editImageFile)
        Object.assign(updated, {
          mediaSource: 'supabase',
          mediaType: 'image',
          mediaPath: upload.mediaPath,
          mediaMimeType: upload.mimeType,
        })
      } else if (post.media_path) {
        Object.assign(updated, {
          mediaSource: post.media_source,
          mediaType: post.media_type,
          mediaPath: post.media_path,
          mediaMimeType: post.media_mime_type,
        })
      }
      await updateAdminContent(post.id, updated, accessToken)
      setEditingPostId('')
      setEditImageFile(null)
      setNotice('Announcement updated.')
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function deletePost(post) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      await deleteAdminContent(post.id, accessToken)
      setNotice('Announcement deleted.')
      setReloadToken((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  const title = section === 'Announcements' ? 'Announcements' : 'Parish content'

  return (
    <section className="admin-feature">
      <header className="admin-feature-header">
        <div>
          <span className="eyebrow">PUBLISH TO THE PARISH APP</span>
          <h1>{title}</h1>
          <p>Prepare sermons, Sunday school lessons, devotionals, and announcements for members.</p>
        </div>
      </header>

      <form className="admin-form-card" onSubmit={createPost}>
        <h2>Create parish content</h2>
        <div className="admin-form-grid">
          {section !== 'Announcements' && (
            <label className="admin-field">
              <span>Content type</span>
              <SearchableSelect
                ariaLabel="Content type"
                value={formType}
                onChange={(value) => {
                  setFormType(value)
                  setAnnouncementImageFile(null)
                }}
                options={types.map((item) => ({ value: item.value, label: item.label }))}
              />
            </label>
          )}
          <label className="admin-field">
            <span>Title</span>
            <input name="title" required minLength={2} maxLength={150} />
          </label>
          <label className="admin-field">
            <span>Scripture reference (optional)</span>
            <input name="scriptureReference" maxLength={120} placeholder="e.g. John 3:16" />
          </label>
          {formType === 'sermon' && section !== 'Announcements' && (
            <>
              <label className="admin-field">
                <span>Media type (optional)</span>
                <SearchableSelect
                  ariaLabel="Sermon media type"
                  value={mediaType}
                  onChange={(value) => {
                    setMediaType(value)
                    setMediaFile(null)
                  }}
                  options={[
                    { value: 'audio', label: 'Audio' },
                    { value: 'video', label: 'Video' },
                  ]}
                />
              </label>
              <label className="admin-field">
                <span>Media source</span>
                <SearchableSelect
                  ariaLabel="Sermon media source"
                  value={mediaSource}
                  onChange={(value) => {
                    setMediaSource(value)
                    setMediaFile(null)
                  }}
                  options={[
                    { value: 'supabase', label: 'Upload to Daystar (up to 50 MB)' },
                    { value: 'google_drive', label: 'Google Drive link' },
                  ]}
                />
              </label>
              {mediaSource === 'supabase' ? (
                <label className="admin-field admin-field-wide">
                  <span>{mediaType === 'audio' ? 'Audio file' : 'Video file'} (optional)</span>
                  <FileDropzone
                    file={mediaFile}
                    onChange={setMediaFile}
                    accept={mediaType === 'audio'
                      ? 'audio/aac,audio/mp4,audio/mpeg,audio/ogg,audio/wav,audio/webm'
                      : 'video/mp4,video/ogg,video/quicktime,video/webm'}
                    label={mediaType === 'audio' ? 'sermon audio' : 'sermon video'}
                    invalidMessage={`Choose a supported ${mediaType} file.`}
                    disabled={busy}
                  />
                  <small className="admin-field-help">Files are publicly playable and downloadable after publishing. Maximum size: 50 MB. For larger files, use a publicly shared Google Drive link.</small>
                </label>
              ) : (
                <label className="admin-field admin-field-wide">
                  <span>Google Drive sharing link (optional)</span>
                  <input name="mediaUrl" type="url" placeholder="https://drive.google.com/file/d/…" />
                  <small className="admin-field-help">Set sharing access to “Anyone with the link” so members can play and download the file.</small>
                </label>
              )}
            </>
          )}
          {(section === 'Announcements' || formType === 'announcement') && (
            <label className="admin-field admin-field-wide announcement-image-field">
              <span>Announcement image (optional, JPEG, PNG, or WebP; up to 10 MB)</span>
              <FileDropzone
                file={announcementImageFile}
                onChange={setAnnouncementImageFile}
                accept="image/jpeg,image/png,image/webp"
                label="announcement image"
                invalidMessage="Choose a JPEG, PNG, or WebP announcement image."
                maxFileSize={maxAnnouncementImageBytes}
                maxFileSizeMessage="Announcement images must be 10 MB or smaller."
                disabled={busy}
              />
            </label>
          )}
          <label className="admin-field admin-field-wide">
            <span>Message or lesson</span>
            <textarea name="body" required minLength={2} maxLength={12000} rows={7} />
          </label>
          <label className="admin-field">
            <span>Publication</span>
            <SearchableSelect
              ariaLabel="Publication status"
              name="status"
              defaultValue="published"
              options={[
                { value: 'published', label: 'Publish now' },
                { value: 'draft', label: 'Save draft' },
              ]}
            />
          </label>
        </div>
        <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save content'}</button>
      </form>

      <section className="admin-form-card">
        <header className="admin-department-heading">
          <div><h2>Published and draft content</h2><p>Change publication status or archive items.</p></div>
          {section !== 'Announcements' && (
            <label className="admin-filter-field">
              <span className="sr-only">Filter content</span>
              <SearchableSelect
                ariaLabel="Filter content"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: '', label: 'All content' },
                  ...types.map((item) => ({ value: item.value, label: item.label })),
                ]}
              />
            </label>
          )}
        </header>
        {loadError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading content</button>}
        {loading ? <p className="dashboard-loading" role="status">Loading parish content…</p> : null}
        <div className="admin-post-list">
          {content.map((post) => (
            <article className="admin-post-card admin-content-card" key={post.id}>
              {editingPostId === post.id ? (
                <form className="admin-form-grid admin-post-edit-form" onSubmit={(event) => editPost(event, post)}>
                  <label className="admin-field">
                    <span>Title</span>
                    <input name="title" required minLength={2} maxLength={150} defaultValue={post.title} />
                  </label>
                  <label className="admin-field">
                    <span>Scripture reference (optional)</span>
                    <input name="scriptureReference" maxLength={120} defaultValue={post.scripture_reference || ''} />
                  </label>
                  <label className="admin-field admin-field-wide">
                    <span>Announcement image (optional)</span>
                    <FileDropzone
                      file={editImageFile}
                      onChange={setEditImageFile}
                      accept="image/jpeg,image/png,image/webp"
                      label="announcement image"
                      invalidMessage="Choose a JPEG, PNG, or WebP announcement image."
                      maxFileSize={maxAnnouncementImageBytes}
                      maxFileSizeMessage="Announcement images must be 10 MB or smaller."
                      disabled={busy}
                    />
                  </label>
                  <label className="admin-field admin-field-wide">
                    <span>Message</span>
                    <textarea name="body" required minLength={2} maxLength={12000} rows={6} defaultValue={post.body} />
                  </label>
                  <label className="admin-field">
                    <span>Publication</span>
                    <SearchableSelect
                      ariaLabel="Announcement publication status"
                      name="status"
                      defaultValue={post.status === 'archived' ? 'draft' : post.status}
                      options={[
                        { value: 'published', label: 'Publish now' },
                        { value: 'draft', label: 'Save draft' },
                      ]}
                    />
                  </label>
                  <div className="admin-post-actions admin-post-edit-actions">
                    <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
                    <button className="button button-outline" disabled={busy} type="button" onClick={() => { setEditingPostId(''); setEditImageFile(null) }}>Cancel</button>
                  </div>
                </form>
              ) : (
              <div>
                <span className="admin-post-type">{typeLabels[post.content_type]}</span>
                <span className={`admin-status-pill admin-status-${post.status}`}>{post.status}</span>
                <h3>{post.title}</h3>
                {post.scripture_reference && <small>{post.scripture_reference}</small>}
                {post.media_type === 'image' && post.media_url && (
                  <img className="published-content-image admin-announcement-image" src={post.media_url} alt="" loading="lazy" />
                )}
                {post.media_url && <p className="admin-post-media">{post.media_type === 'image' ? 'Announcement image' : `Sermon ${post.media_type}`} · {post.media_source === 'google_drive' ? 'Google Drive' : 'Daystar storage'}</p>}
                <p className="admin-post-body">{post.body}</p>
                <time>{formatDate(post.published_at || post.created_at)}</time>
              </div>
              )}
              <div className="admin-post-actions">
                {post.status !== 'published' && post.status !== 'archived' && (
                  <button className="button button-primary" disabled={busy} onClick={() => changeStatus(post, 'published')} type="button">Publish</button>
                )}
                {post.status === 'published' && (
                  <button className="button button-outline" disabled={busy} onClick={() => changeStatus(post, 'draft')} type="button">
                    {post.content_type === 'announcement' ? 'End announcement' : 'Unpublish'}
                  </button>
                )}
                {post.status !== 'archived' && (
                  <button className="admin-remove-button" disabled={busy} onClick={() => changeStatus(post, 'archived')} type="button">Archive</button>
                )}
                {post.content_type === 'announcement' && editingPostId !== post.id && (
                  <>
                    <button className="button button-outline" disabled={busy} onClick={() => { setEditingPostId(post.id); setEditImageFile(null) }} type="button">Edit</button>
                    <button className="admin-remove-button" disabled={busy} onClick={() => deletePost(post)} type="button">Delete</button>
                  </>
                )}
              </div>
            </article>
          ))}
          {!loading && !loadError && content.length === 0 && (
            <IllustratedEmptyState
              icon="bible"
              title="No content in this section yet"
              description="Add a parish resource to make it available to your community."
            />
          )}
        </div>
      </section>
    </section>
  )
}
