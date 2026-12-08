import { useEffect, useRef, useState } from 'react'
import FileDropzone from '../components/FileDropzone.jsx'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import Icon from '../components/Icon.jsx'
import ProfilePhotoCropper from '../components/ProfilePhotoCropper.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import useToastMessages from '../hooks/useToastMessages.js'
import {
  createMemberGalleryPhoto,
  createMemberGalleryUploadUrl,
  createBirthdayPhotoUploadUrl,
  createProfilePhotoUploadUrl,
  fetchMemberGallery,
  fetchSmsPreference,
  saveProfileBirthday,
  saveBirthdayPhoto,
  saveProfilePhoto,
  saveSmsPreference,
  uploadSignedImage,
} from '../services/api.js'
import '../styles/photo-gallery.css'
import '../styles/settings-page.css'

const imageAccept = 'image/jpeg,image/png,image/webp'
const maxImageBytes = 10 * 1024 * 1024

function selectedImage(file) {
  if (!(file instanceof File) || file.size === 0) throw new Error('Choose a photo to upload.')
  if (file.size > maxImageBytes) throw new Error('Photos must be 10 MB or smaller.')
  return file
}

export default function MemberProfilePage({
  user,
  accessToken,
  onProfileUpdated,
  onBirthdayUpdated,
  onBirthdayPhotoUpdated,
}) {
  const realtimeRefresh = useAppDataRefresh(['member_gallery_photos', 'user_profiles'])
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const [profilePhoto, setProfilePhoto] = useState(null)
  const profilePhotoCropperRef = useRef(null)
  const [galleryPhoto, setGalleryPhoto] = useState(null)
  const [birthdayBusy, setBirthdayBusy] = useState(false)
  const [birthdayPhoto, setBirthdayPhoto] = useState(null)
  const [birthdayPhotoBusy, setBirthdayPhotoBusy] = useState(false)
  const [smsOptIn, setSmsOptIn] = useState(false)
  const [smsPreferenceBusy, setSmsPreferenceBusy] = useState(false)
  const [smsPreferenceLoaded, setSmsPreferenceLoaded] = useState(false)
  const [smsPreferenceError, setSmsPreferenceError] = useState('')
  const [smsPreferenceReloadToken, setSmsPreferenceReloadToken] = useState(0)
  const [activeModal, setActiveModal] = useState('')
  const modalCloseRef = useRef(null)
  const profileItems = [
    { label: 'Full name', complete: Boolean(user.displayName) },
    { label: 'Email or phone', complete: Boolean(user.email || user.phone) },
    { label: 'Profile photo', complete: Boolean(user.avatarUrl), target: 'profile-photo' },
    { label: 'Birthday', complete: Boolean(user.birthDate), target: 'profile-birthday' },
  ]
  const completedProfileItems = profileItems.filter((item) => item.complete).length
  const activeModalTitle = {
    'profile-photo': 'Profile photo',
    'profile-birthday': 'Birthday reminders',
    'sms-preferences': 'Parish SMS preferences',
    'birthday-photo': 'Birthday celebration photo',
    gallery: 'My photo gallery',
  }[activeModal]
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
  ])

  useEffect(() => {
    if (!activeModal) return undefined
    const previousFocus = document.activeElement
    modalCloseRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!busy && !birthdayBusy && !birthdayPhotoBusy && !smsPreferenceBusy) closeModal()
        return
      }
      if (event.key !== 'Tab') return
      const controls = document.querySelectorAll('.settings-modal button:not(:disabled), .settings-modal input:not(:disabled), .settings-modal [tabindex="0"]')
      if (!controls.length) return
      const firstControl = controls[0]
      const lastControl = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault()
        lastControl.focus()
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault()
        firstControl.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [activeModal, birthdayBusy, birthdayPhotoBusy, busy, smsPreferenceBusy])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')
    fetchMemberGallery(accessToken, { signal: controller.signal })
      .then(setPhotos)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, reloadToken])

  useEffect(() => {
    if (user.role === 'admin') return undefined
    const controller = new AbortController()
    setSmsPreferenceLoaded(false)
    setSmsPreferenceError('')
    fetchSmsPreference(accessToken, { signal: controller.signal })
      .then((preference) => {
        setSmsOptIn(preference.smsOptIn)
        setSmsPreferenceLoaded(true)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setSmsPreferenceError(error.message)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh, smsPreferenceReloadToken, user.role])

  async function changeProfilePhoto(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      selectedImage(profilePhoto)
      const file = selectedImage(await profilePhotoCropperRef.current?.createCroppedFile())
      const upload = await createProfilePhotoUploadUrl(file, accessToken)
      await uploadSignedImage(upload, file)
      const updated = await saveProfilePhoto(upload.objectPath, upload.mimeType, accessToken)
      onProfileUpdated(updated.avatarUrl)
      formElement.reset()
      setProfilePhoto(null)
      setNotice('Your profile photo has been updated.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function addGalleryPhoto(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    setActionError('')
    setNotice('')
    try {
      const file = selectedImage(galleryPhoto)
      const upload = await createMemberGalleryUploadUrl(file, accessToken)
      await uploadSignedImage(upload, file)
      await createMemberGalleryPhoto({
        objectPath: upload.objectPath,
        mimeType: upload.mimeType,
        caption: form.get('caption'),
      }, accessToken)
      formElement.reset()
      setGalleryPhoto(null)
      setNotice('Photo added to your private gallery.')
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveBirthday(event) {
    event.preventDefault()
    setBirthdayBusy(true)
    setActionError('')
    setNotice('')
    try {
      const form = new FormData(event.currentTarget)
      const updated = await saveProfileBirthday(form.get('birthDate') || null, accessToken)
      onBirthdayUpdated(updated.birthDate)
      setNotice(updated.birthDate ? 'Your birthday has been saved privately.' : 'Your birthday has been removed.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBirthdayBusy(false)
    }
  }

  async function changeBirthdayPhoto(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    setBirthdayPhotoBusy(true)
    setActionError('')
    setNotice('')
    try {
      const file = selectedImage(birthdayPhoto)
      const upload = await createBirthdayPhotoUploadUrl(file, accessToken)
      await uploadSignedImage(upload, file)
      const updated = await saveBirthdayPhoto(upload.objectPath, upload.mimeType, accessToken)
      onBirthdayPhotoUpdated(updated.birthdayPhotoUrl)
      formElement.reset()
      setBirthdayPhoto(null)
      setNotice('Your birthday celebration photo has been updated.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBirthdayPhotoBusy(false)
    }
  }

  async function updateSmsPreference(event) {
    event.preventDefault()
    setSmsPreferenceBusy(true)
    setActionError('')
    setNotice('')
    try {
      const preference = await saveSmsPreference(smsOptIn, accessToken)
      setSmsOptIn(preference.smsOptIn)
      setNotice(preference.smsOptIn
        ? 'You are opted in to parish SMS messages. You can change this anytime.'
        : 'You are opted out of parish SMS messages.')
      setSmsPreferenceError('')
    } catch (error) {
      setSmsPreferenceError(error.message)
    } finally {
      setSmsPreferenceBusy(false)
    }
  }

  function openModal(modal) {
    setActionError('')
    setNotice('')
    setSmsPreferenceError('')
    setActiveModal(modal)
  }

  function closeModal() {
    setActiveModal('')
    setProfilePhoto(null)
    setBirthdayPhoto(null)
    setGalleryPhoto(null)
  }

  return (
    <section className="photo-gallery-page">
      <header className="admin-feature-header">
        <div><span className="eyebrow">YOUR ACCOUNT</span><h1>My profile</h1><p>Manage your profile photo and personal gallery.</p></div>
      </header>

      <section className="profile-summary-card">
        <div className={`profile-photo-preview${user.role === 'admin' ? ' is-admin-avatar' : ''}`}>
          {user.role === 'admin' || user.avatarUrl
            ? <img
                src={user.role === 'admin' ? '/logo/logo%201.png' : user.avatarUrl}
                alt={`${user.displayName || 'Daystar'} profile`}
              />
            : <span aria-label="No profile photo">{user.displayName?.[0]?.toUpperCase() || 'M'}</span>}
        </div>
        <div>
          <span className="eyebrow">{user.role === 'admin' ? 'DAYSTAR ADMINISTRATOR' : 'DAYSTAR MEMBER'}</span>
          <h2>{user.displayName}</h2>
          <p>{user.email || user.phone || 'Your parish account'}</p>
        </div>
      </section>

      {user.role !== 'admin' && (
        <section className="profile-completion" aria-labelledby="profile-completion-title">
          <div className="profile-completion-heading">
            <div>
              <span className="eyebrow">PROFILE DETAILS</span>
              <h2 id="profile-completion-title">Complete your profile</h2>
              <p>{completedProfileItems} of {profileItems.length} details added</p>
            </div>
            <span className="profile-completion-count" aria-hidden="true">{Math.round((completedProfileItems / profileItems.length) * 100)}%</span>
          </div>
          <progress className="profile-completion-progress" max={profileItems.length} value={completedProfileItems} aria-label={`${completedProfileItems} of ${profileItems.length} profile details completed`} />
          <ul className="profile-completion-list">
            {profileItems.map((item) => (
              <li className={item.complete ? 'is-complete' : ''} key={item.label}>
                <span aria-hidden="true">{item.complete ? '✓' : '○'}</span>
                <span>{item.label}</span>
                {!item.complete && item.target && (
                  <button className="text-link" type="button" onClick={() => openModal(item.target)}>Add</button>
                )}
              </li>
            ))}
          </ul>
          <p className="profile-completion-note">Your birthday is private. Only the day and month are used for parish celebrations.</p>
        </section>
      )}

      {user.role !== 'admin' && (
        <form className="admin-form-card photo-upload-card" id="profile-photo" onSubmit={changeProfilePhoto}>
          <h2>Profile photo</h2>
          <p className="admin-muted">Choose a JPEG, PNG, or WebP image up to 10 MB. Your photo appears on your member profile.</p>
          <div className="admin-field">
            <span>Choose a new profile photo</span>
            <FileDropzone
              file={profilePhoto}
              onChange={(file) => {
                setActionError('')
                setProfilePhoto(file)
              }}
              accept={imageAccept}
              label="profile photo"
              invalidMessage="Choose a JPEG, PNG, or WebP image."
              maxFileSize={maxImageBytes}
              disabled={busy}
            />
          </div>
          {profilePhoto && (
            <ProfilePhotoCropper
              ref={profilePhotoCropperRef}
              file={profilePhoto}
              onError={setActionError}
            />
          )}
          <button className="button button-primary" disabled={busy || !profilePhoto} type="submit">
            {busy ? 'Uploading…' : 'Crop and save profile photo'}
          </button>
        </form>
      )}
      {user.role === 'admin' && (
        <p className="admin-muted profile-admin-note">Administrator profiles use the official Daystar logo.</p>
      )}

      <section className="settings-control-list" aria-label="Profile controls">
        {user.role !== 'admin' && (
          <div className="settings-control-row profile-control-photo-row">
            <span className="settings-control-icon"><Icon name="profile" size={19} /></span>
            <span className="settings-control-copy"><strong>Profile photo</strong><small>Update the photo shown on your member profile</small></span>
            <button className="text-link" type="button" onClick={() => openModal('profile-photo')}>
              {user.avatarUrl ? 'Edit' : 'Add'}
            </button>
          </div>
        )}
        <button className="settings-control-row" type="button" onClick={() => openModal('profile-birthday')}>
          <span className="settings-control-icon"><Icon name="events" size={19} /></span>
          <span className="settings-control-copy"><strong>Birthday reminders</strong><small>{user.birthDate ? 'Your birthday is saved privately' : 'Add or update your birthday'}</small></span>
          <Icon name="chevron" size={18} />
        </button>
        {user.role !== 'admin' && (
          <>
            <button className="settings-control-row" type="button" onClick={() => openModal('sms-preferences')}>
              <span className="settings-control-icon"><Icon name="settings" size={19} /></span>
              <span className="settings-control-copy"><strong>Parish SMS preferences</strong><small>{smsPreferenceLoaded ? smsOptIn ? 'Optional parish SMS is enabled' : 'Optional parish SMS is disabled' : 'Manage optional parish text messages'}</small></span>
              <Icon name="chevron" size={18} />
            </button>
            <button className="settings-control-row" type="button" onClick={() => openModal('birthday-photo')}>
              <span className="settings-control-icon"><Icon name="profile" size={19} /></span>
              <span className="settings-control-copy"><strong>Birthday celebration photo</strong><small>{user.birthdayPhotoUrl ? 'Update your birthday photo' : 'Choose a photo for your birthday'}</small></span>
              <Icon name="chevron" size={18} />
            </button>
          </>
        )}
        <button className="settings-control-row" type="button" onClick={() => openModal('gallery')}>
          <span className="settings-control-icon"><Icon name="community" size={19} /></span>
          <span className="settings-control-copy"><strong>My photo gallery</strong><small>{photos.length} private photo{photos.length === 1 ? '' : 's'}</small></span>
          <Icon name="chevron" size={18} />
        </button>
      </section>

      {activeModal && (
        <div
          className="settings-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !busy &&
              !birthdayBusy &&
              !birthdayPhotoBusy &&
              !smsPreferenceBusy
            ) closeModal()
          }}
        >
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
            <header className="settings-modal-header">
              <div><span className="eyebrow">MY PROFILE</span><h2 id="profile-modal-title">{activeModalTitle}</h2></div>
              <button
                className="settings-modal-close"
                ref={modalCloseRef}
                type="button"
                onClick={closeModal}
                aria-label="Close profile dialog"
                disabled={busy || birthdayBusy || birthdayPhotoBusy || smsPreferenceBusy}
              >
                <Icon name="close" size={17} />
              </button>
            </header>

            {actionError && <p className="settings-error" role="alert">{actionError}</p>}
            {notice && <p className="settings-notice" role="status">{notice}</p>}

            {activeModal === 'profile-photo' && user.role !== 'admin' && (
              <form className="settings-modal-form" id="profile-photo" onSubmit={changeProfilePhoto}>
                <p className="admin-muted">Choose a JPEG, PNG, or WebP image up to 10 MB. Your photo appears on your member profile.</p>
                <div className="admin-field">
                  <span>Choose a new profile photo</span>
                  <FileDropzone
                    file={profilePhoto}
                    onChange={setProfilePhoto}
                    accept={imageAccept}
                    label="profile photo"
                    invalidMessage="Choose a JPEG, PNG, or WebP image."
                    disabled={busy}
                  />
                </div>
                <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Uploading…' : 'Update profile photo'}</button>
              </form>
            )}

            {activeModal === 'profile-birthday' && (
              <form className="settings-modal-form" id="profile-birthday" onSubmit={saveBirthday}>
                <p className="admin-muted">Your full date of birth and age stay private from other members. Only the day and month and your name appear on signed-in parish dashboards for celebrations.</p>
                <label className="admin-field">
                  <span>Date of birth</span>
                  <input
                    name="birthDate"
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    defaultValue={user.birthDate || ''}
                  />
                </label>
                <button className="button button-primary" disabled={birthdayBusy} type="submit">
                  {birthdayBusy ? 'Saving…' : 'Save birthday'}
                </button>
              </form>
            )}

            {activeModal === 'sms-preferences' && user.role !== 'admin' && (
              <form className="settings-modal-form" onSubmit={updateSmsPreference}>
                <p className="admin-muted">Choose whether Daystar may send optional parish SMS, including birthday greetings and relevant worker follow-ups. Your choice can be changed anytime.</p>
                {smsPreferenceError && <p className="settings-error" role="alert">{smsPreferenceError}</p>}
                {smsPreferenceError && !smsPreferenceLoaded && (
                  <button
                    className="text-link"
                    onClick={() => setSmsPreferenceReloadToken((token) => token + 1)}
                    type="button"
                  >
                    Retry loading SMS preference
                  </button>
                )}
                <label className="admin-checkbox-field">
                  <input
                    checked={smsOptIn}
                    disabled={!smsPreferenceLoaded || smsPreferenceBusy}
                    onChange={(event) => setSmsOptIn(event.target.checked)}
                    type="checkbox"
                  />
                  <span>I agree to receive optional parish SMS messages.</span>
                </label>
                <button className="button button-primary" disabled={smsPreferenceBusy || !smsPreferenceLoaded} type="submit">
                  {smsPreferenceBusy ? 'Saving…' : 'Save SMS preference'}
                </button>
              </form>
            )}

            {activeModal === 'birthday-photo' && user.role !== 'admin' && (
              <form className="settings-modal-form" onSubmit={changeBirthdayPhoto}>
                <p className="admin-muted">This optional photo is shown to signed-in parish users on your birthday. Your profile photo is used if you do not upload one.</p>
                {user.birthdayPhotoUrl && (
                  <div className="birthday-photo-current">
                    <img src={user.birthdayPhotoUrl} alt="Your current birthday celebration photo" />
                    <span>Current birthday photo</span>
                  </div>
                )}
                <div className="admin-field">
                  <span>Choose a birthday photo</span>
                  <FileDropzone
                    file={birthdayPhoto}
                    onChange={setBirthdayPhoto}
                    accept={imageAccept}
                    label="birthday celebration photo"
                    invalidMessage="Choose a JPEG, PNG, or WebP image."
                    disabled={birthdayPhotoBusy}
                  />
                </div>
                <button className="button button-primary" disabled={birthdayPhotoBusy} type="submit">
                  {birthdayPhotoBusy ? 'Uploading…' : 'Save birthday photo'}
                </button>
              </form>
            )}

            {activeModal === 'gallery' && (
              <div className="settings-modal-form">
                <p className="admin-muted">Your uploaded photos are private to your signed-in account.</p>
                <form className="member-gallery-upload-form" onSubmit={addGalleryPhoto}>
                  <div className="admin-field">
                    <span>Choose a photo</span>
                    <FileDropzone
                      file={galleryPhoto}
                      onChange={setGalleryPhoto}
                      accept={imageAccept}
                      label="gallery photo"
                      invalidMessage="Choose a JPEG, PNG, or WebP image."
                      disabled={busy}
                    />
                  </div>
                  <label className="admin-field">
                    <span>Caption (optional)</span>
                    <input name="caption" maxLength={300} placeholder="Add a caption" />
                  </label>
                  <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Uploading…' : 'Add to my gallery'}</button>
                </form>
                {loadError && <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry loading your photos</button>}
                {loading && <p className="dashboard-loading" role="status">Loading your photos…</p>}
                {!loading && !loadError && photos.length === 0 && (
                  <IllustratedEmptyState
                    icon="community"
                    title="Your gallery is ready"
                    description="Photos you upload here remain private to your account."
                  />
                )}
                <div className="member-gallery-grid">
                  {photos.map((photo) => (
                    <article className="member-gallery-card" key={photo.id}>
                      <img src={photo.signed_url} alt={photo.caption || 'Personal gallery photo'} loading="lazy" />
                      <div><p>{photo.caption || 'My photo'}</p><time>{new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(new Date(photo.created_at))}</time></div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
