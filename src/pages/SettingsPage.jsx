import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  fetchBiblePreference,
  fetchBibleTranslations,
  saveBiblePreference,
} from '../services/api.js'
import '../styles/settings-page.css'

export default function SettingsPage({ accessToken }) {
  const realtimeRefresh = useAppDataRefresh(['bible_preferences'])
  const [translations, setTranslations] = useState([])
  const [defaultTranslationId, setDefaultTranslationId] = useState('kjv')
  const [savedTranslationId, setSavedTranslationId] = useState('kjv')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!accessToken) {
      setError('Sign in to manage your settings.')
      setLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')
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

  const translationOptions = translations.map((translation) => ({
    value: translation.id,
    label: `${translation.language} · ${translation.abbreviation}`,
  }))

  return (
    <section className="settings-page">
      <header className="settings-page-heading">
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>Settings</h1>
        <p>Choose how your Bible reader opens.</p>
      </header>

      <form className="settings-card" onSubmit={saveSettings}>
        <div className="settings-card-heading">
          <span className="settings-card-icon"><Icon name="bible" size={19} /></span>
          <div>
            <h2>Bible reading</h2>
            <p>Your selection is saved to your account and used as the reader’s default.</p>
          </div>
        </div>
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
        <button
          className="button button-primary settings-save"
          disabled={loading || saving || defaultTranslationId === savedTranslationId}
          type="submit"
        >
          {loading ? 'Loading settings…' : saving ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </section>
  )
}
