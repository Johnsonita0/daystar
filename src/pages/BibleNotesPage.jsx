import { useEffect, useState } from 'react'
import { fetchBibleNotes } from '../services/api.js'
import '../styles/bible-notes.css'

function formatUpdatedAt(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function BibleNotesPage({ accessToken }) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!accessToken) {
      setError('Sign in to view your saved Bible notes.')
      setLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchBibleNotes({ accessToken, signal: controller.signal })
      .then(setNotes)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [accessToken])

  return (
    <section className="bible-notes-page">
      <header className="bible-notes-heading">
        <span className="eyebrow">PERSONAL STUDY</span>
        <h1>My Notes</h1>
        <p>Your saved Bible notes, kept private to your account.</p>
      </header>

      {loading && <p className="bible-notes-status" role="status">Loading your notes…</p>}
      {error && <p className="bible-notes-error" role="alert">{error}</p>}
      {!loading && !error && notes.length === 0 && (
        <div className="bible-notes-empty">
          <strong>No saved notes yet</strong>
          <p>Select a verse in the Bible reader and use Add note to save a thought.</p>
        </div>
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
