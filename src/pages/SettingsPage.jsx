import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import AdminBirthdaySmsSettings from '../components/AdminBirthdaySmsSettings.jsx'
import PushNotificationSettings from '../components/PushNotificationSettings.jsx'
import PinCodeInput from '../components/PinCodeInput.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  fetchBiblePreference,
  fetchBibleTranslations,
  fetchLockPinStatus,
  resetLockPin,
  saveBiblePreference,
  saveLockPin,
  updateAccountPassword,
} from '../services/api.js'
import { NEW_PASSWORD_REQUIREMENTS, validateNewPassword } from '../utils/passwordPolicy.js'
import '../styles/settings-page.css'

export default function SettingsPage({ accessToken, isAdmin = false, onLockPinUpdated }) {
  const realtimeRefresh = useAppDataRefresh(['bible_preferences'])
  const [translations, setTranslations] = useState([])
  const [defaultTranslationId, setDefaultTranslationId] = useState('kjv')
  const [savedTranslationId, setSavedTranslationId] = useState('kjv')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pinStatus, setPinStatus] = useState(null)
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [pinNotice, setPinNotice] = useState('')
  const [pinSaving, setPinSaving] = useState(false)
  const [pinResetMode, setPinResetMode] = useState(false)
  const [pinResetPassword, setPinResetPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [activeModal, setActiveModal] = useState('')
  const modalCloseRef = useRef(null)

  useEffect(() => {
    if (!activeModal) return undefined
    const previousFocus = document.activeElement
    modalCloseRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!saving && !pinSaving && !passwordSaving) setActiveModal('')
        return
      }
      if (event.key !== 'Tab') return
      const buttons = document.querySelectorAll('.settings-modal button:not(:disabled), .settings-modal input:not(:disabled), .settings-modal [tabindex="0"]')
      if (!buttons.length) return
      const firstElement = buttons[0]
      const lastElement = buttons[buttons.length - 1]
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [activeModal, passwordSaving, pinSaving, saving])

  useEffect(() => {
    if (!accessToken) {
      setError('Sign in to manage your settings.')
      setLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')
    setPinError('')
    setPinStatus(null)
    Promise.all([
      fetchBibleTranslations({ signal: controller.signal }),
      fetchBiblePreference(accessToken, { signal: controller.signal }),
    ])
      .then(([availableTranslations, preference]) => {
        setTranslations(availableTranslations)
        setDefaultTranslationId(preference.defaultTranslationId)
        setSavedTranslationId(preference.defaultTranslationId)
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    fetchLockPinStatus(accessToken, { signal: controller.signal })
      .then(setPinStatus)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setPinError(requestError.message)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh])

  async function saveSettings(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const saved = await saveBiblePreference(defaultTranslationId, accessToken)
      setDefaultTranslationId(saved.defaultTranslationId)
      setSavedTranslationId(saved.defaultTranslationId)
      setNotice('Your default Bible translation has been saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  function openModal(modal) {
    setError('')
    setNotice('')
    setPinError('')
    setPinNotice('')
    setPasswordError('')
    setPasswordNotice('')
    setPinResetMode(false)
    setPinResetPassword('')
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
    setActiveModal(modal)
  }

  function closeModal() {
    setActiveModal('')
    setPinResetMode(false)
    setPinResetPassword('')
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
  }

  async function savePin(event) {
    event.preventDefault()
    if (!/^\d{4}$/.test(newPin) || newPin !== confirmPin) {
      setPinError(newPin === confirmPin ? 'Enter a four-digit PIN.' : 'The PINs do not match.')
      return
    }
    setPinSaving(true)
    setPinError('')
    setPinNotice('')
    try {
      const saved = pinResetMode
        ? await resetLockPin(newPin, pinResetPassword, accessToken)
        : await saveLockPin(newPin, currentPin, accessToken)
      setPinStatus(saved)
      onLockPinUpdated?.(saved.hasPin)
      setPinNotice(pinResetMode
        ? 'Your lock PIN has been reset.'
        : pinStatus?.hasPin ? 'Your lock PIN has been changed.' : 'Your lock PIN has been created.')
      setCurrentPin('')
      setNewPin('')
      setConfirmPin('')
      setPinResetMode(false)
      setPinResetPassword('')
    } catch (requestError) {
      setPinError(requestError.message)
    } finally {
      setPinSaving(false)
    }
  }

  async function changePassword(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const newPassword = form.get('newPassword')
    const passwordError = validateNewPassword(newPassword)
    if (passwordError) {
      setPasswordError(passwordError)
      return
    }
    if (newPassword !== form.get('confirmPassword')) {
      setPasswordError('The passwords do not match.')
      return
    }
    setPasswordSaving(true)
    setPasswordError('')
    setPasswordNotice('')
    try {
      const result = await updateAccountPassword(form.get('currentPassword'), newPassword, accessToken)
      setPasswordNotice(result.emailNotification?.sent === false
        ? 'Your password changed, but the notification email could not be sent.'
        : 'Your password has been changed.')
      formElement.reset()
    } catch (requestError) {
      setPasswordError(requestError.message)
    } finally {
      setPasswordSaving(false)
    }
  }

  const translationOptions = translations.map((translation) => ({
    value: translation.id,
    label: `${translation.language} · ${translation.abbreviation}`,
  }))

  const activeModalTitle = {
    bible: 'Bible reading',
    pin: pinStatus?.hasPin ? 'Change lock PIN' : 'Create lock PIN',
    password: 'Change password',
  }[activeModal]

  return (
    <section className="settings-page">
      <header className="settings-page-heading">
        <span className="eyebrow">{isAdmin ? 'ADMINISTRATION' : 'YOUR ACCOUNT'}</span>
        <h1>{isAdmin ? 'Admin settings' : 'Settings'}</h1>
        <p>{isAdmin ? 'Manage parish and account settings.' : 'Choose an account setting to manage.'}</p>
      </header>

      <div className="settings-control-list" aria-label="Account settings">
        <button className="settings-control-row" type="button" onClick={() => openModal('bible')}>
          <span className="settings-control-icon"><Icon name="bible" size={19} /></span>
          <span className="settings-control-copy"><strong>Bible reading</strong><small><span className={loading ? 'data-skeleton-inline' : undefined} aria-busy={loading}>{loading ? 'Loading translation' : `Default translation: ${translationOptions.find((option) => option.value === savedTranslationId)?.label || 'King James Version · KJV'}`}</span></small></span>
          <Icon name="chevron" size={18} />
        </button>
        <button className="settings-control-row" type="button" onClick={() => openModal('pin')}>
          <span className="settings-control-icon"><Icon name="settings" size={19} /></span>
          <span className="settings-control-copy"><strong>Workspace lock PIN</strong><small><span className={pinStatus === null ? 'data-skeleton-inline' : undefined} aria-busy={pinStatus === null}>{pinStatus === null ? 'Checking PIN status' : pinStatus.hasPin ? 'PIN created · locks after 10 minutes idle' : 'Create a PIN · locks after 10 minutes idle'}</span></small></span>
          <Icon name="chevron" size={18} />
        </button>
        <button className="settings-control-row" type="button" onClick={() => openModal('password')}>
          <span className="settings-control-icon"><Icon name="profile" size={19} /></span>
          <span className="settings-control-copy"><strong>Account password</strong><small>Change your sign-in password</small></span>
          <Icon name="chevron" size={18} />
        </button>
      </div>

      <PushNotificationSettings accessToken={accessToken} />

      {isAdmin && <AdminBirthdaySmsSettings accessToken={accessToken} />}

      {activeModal && (
        <div
          className="settings-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving && !pinSaving && !passwordSaving) closeModal()
          }}
        >
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
            <header className="settings-modal-header">
              <div><span className="eyebrow">YOUR ACCOUNT</span><h2 id="settings-modal-title">{activeModalTitle}</h2></div>
              <button className="settings-modal-close" ref={modalCloseRef} type="button" onClick={closeModal} aria-label="Close settings dialog" disabled={saving || pinSaving || passwordSaving}>
                <Icon name="close" size={17} />
              </button>
            </header>

            {activeModal === 'bible' && (
              <form className="settings-modal-form" onSubmit={saveSettings}>
                {error && <p className="settings-error" role="alert">{error}</p>}
                {notice && <p className="settings-notice" role="status">{notice}</p>}
                <label className="settings-field">
                  Default Bible translation
                  <SearchableSelect
                    ariaLabel="Default Bible translation"
                    className="settings-translation-select"
                    disabled={loading || saving || translations.length === 0}
                    onChange={setDefaultTranslationId}
                    options={translationOptions}
                    placeholder="Choose a translation"
                    value={defaultTranslationId}
                  />
                </label>
                <p className="settings-hint">The system default is King James Version (KJV).</p>
                <button className="button button-primary settings-save" disabled={loading || saving || defaultTranslationId === savedTranslationId} type="submit">
                  {loading ? <span className="data-skeleton-inline">Loading settings…</span> : saving ? 'Saving…' : 'Save settings'}
                </button>
              </form>
            )}

            {activeModal === 'pin' && (
              <form className="settings-modal-form" onSubmit={savePin}>
                {pinError && <p className="settings-error" role="alert">{pinError}</p>}
                {pinNotice && <p className="settings-notice" role="status">{pinNotice}</p>}
                {pinStatus?.hasPin && pinResetMode && (
                  <>
                    <p className="settings-hint">Verify your account password to replace the current lock PIN.</p>
                    <label className="settings-field">
                      Account password
                      <input
                        className="settings-security-input"
                        type="password"
                        autoComplete="current-password"
                        maxLength={256}
                        required
                        value={pinResetPassword}
                        onChange={(event) => setPinResetPassword(event.target.value)}
                      />
                    </label>
                  </>
                )}
                {pinStatus?.hasPin && !pinResetMode && <PinCodeInput id="settings-current-pin" label="Current PIN" value={currentPin} onChange={setCurrentPin} />}
                <PinCodeInput id="settings-new-pin" label={pinStatus?.hasPin ? 'New PIN' : 'Four-digit PIN'} value={newPin} onChange={setNewPin} />
                <PinCodeInput id="settings-confirm-pin" label="Confirm PIN" value={confirmPin} onChange={setConfirmPin} />
                {pinStatus?.hasPin && (
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => {
                      setPinResetMode((resetMode) => !resetMode)
                      setPinError('')
                      setPinResetPassword('')
                      setCurrentPin('')
                    }}
                  >
                    {pinResetMode ? 'Use current PIN instead' : 'Forgot your PIN? Reset with account password'}
                  </button>
                )}
                <button className="button button-primary settings-save" type="submit" disabled={pinSaving || pinStatus === null}>
                  {pinStatus === null ? 'Checking PIN settings…' : pinSaving ? 'Saving PIN…' : pinResetMode ? 'Reset lock PIN' : pinStatus.hasPin ? 'Change PIN' : 'Create PIN'}
                </button>
              </form>
            )}

            {activeModal === 'password' && (
              <form className="settings-modal-form" onSubmit={changePassword}>
                {passwordError && <p className="settings-error" role="alert">{passwordError}</p>}
                {passwordNotice && <p className="settings-notice" role="status">{passwordNotice}</p>}
                <label className="settings-field">
                  Current password
                  <input className="settings-security-input" name="currentPassword" type="password" autoComplete="current-password" required maxLength={256} />
                </label>
                <label className="settings-field">
                  New password
                  <input className="settings-security-input" name="newPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={256} />
                  <small>{NEW_PASSWORD_REQUIREMENTS}</small>
                </label>
                <label className="settings-field">
                  Confirm new password
                  <input className="settings-security-input" name="confirmPassword" type="password" autoComplete="new-password" required minLength={6} maxLength={256} />
                </label>
                <button className="button button-primary settings-save" type="submit" disabled={passwordSaving}>
                  {passwordSaving ? 'Updating password…' : 'Change password'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
