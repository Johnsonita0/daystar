import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import IllustratedEmptyState from '../components/IllustratedEmptyState.jsx'
import { fetchBibleNotes } from '../services/api.js'
import {
  getCachedBibleNotes,
  mergeCachedBibleNotes,
} from '../services/offlineBibleNotes.js'
import '../styles/bible-notes.css'

function formatUpdatedAt(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function isNetworkUnavailable(error) {
  return navigator.onLine === false
    || (!error.status && error.message.startsWith('Unable to reach Daystar Connect.'))
}

export default function BibleNotesPage({ accessToken, profileId }) {
  const realtimeRefresh = useAppDataRefresh(['bible_notes'])
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    function handleNotesSynced(event) {
      if (event.detail?.profileId === profileId) {
        setReloadToken((token) => token + 1)
      }
    }
    window.addEventListener('daystar-offline-notes-synced', handleNotesSynced)
    return () => window.removeEventListener('daystar-offline-notes-synced', handleNotesSynced)
  }, [profileId])

  useEffect(() => {
    if (!accessToken || !profileId) {
      setError('Sign in to view your saved Bible notes.')
      setLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')
    setNotice('')
    fetchBibleNotes({ accessToken, signal: controller.signal })
      .then(async (items) => {
        try {
          const mergedNotes = await mergeCachedBibleNotes(profileId, items)
          if (!controller.signal.aborted) setNotes(mergedNotes)
        } catch (storageError) {
          if (!controller.signal.aborted) {
            setNotes(items)
            setNotice(`Your account notes are loaded, but an offline copy could not be updated: ${storageError.message}`)
          }
        }
      })
      .catch(async (requestError) => {
        if (requestError.name === 'AbortError') return
        if (!isNetworkUnavailable(requestError)) {
          setError(requestError.message)
          return
        }
        try {
          const cachedNotes = await getCachedBibleNotes(profileId)
          if (controller.signal.aborted) return
          if (!cachedNotes.length) {
            setError('You are offline and no saved notes are available on this device yet.')
            return
          }
          setNotes(cachedNotes)
          setNotice('Offline notes are shown below. Pending changes will sync when you are online.')
        } catch (storageError) {
          if (!controller.signal.aborted) setError(storageError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, profileId, realtimeRefresh, reloadToken])

  return (
    <section className="bible-notes-page">
      <header className="bible-notes-heading">
        <span className="eyebrow">PERSONAL STUDY</span>
        <h1>My Notes</h1>
        <p>Your saved Bible notes, kept private to your account.</p>
      </header>

      {loading && <p className="bible-notes-status dashboard-loading" role="status">Loading your notes…</p>}
      {error && <p className="bible-notes-error" role="alert">{error}</p>}
      {notice && <p className="bible-notes-status" role="status">{notice}</p>}
      {!loading && !error && notes.length === 0 && (
        <IllustratedEmptyState
          icon="note"
          title="No saved notes yet"
          description="Select a verse in the Bible reader and use Add note to save a thought."
        />
      )}
      {!loading && notes.length > 0 && (
        <div className="bible-notes-list">
          {notes.map((item) => {
            const chapterNumber = Number(item.chapterId.slice(item.bookId.length))
            const updatedAt = formatUpdatedAt(item.updatedAt)
            return (
              <article
                className="bible-note-card"
                key={`${item.translationId}-${item.bookId}-${item.chapterId}-${item.verseNumber}`}
              >
                <header>
                  <strong>
                    {item.translationId.toUpperCase()} · {item.bookId} {chapterNumber}:{item.verseNumber}
                  </strong>
                  {item.pendingSync && <span className="bible-note-pending">Pending sync</span>}
                  {updatedAt && <time dateTime={item.updatedAt}>{updatedAt}</time>}
                </header>
                <p>{item.note}</p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
