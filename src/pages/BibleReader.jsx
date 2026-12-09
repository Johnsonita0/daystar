import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import SearchableSelect from '../components/SearchableSelect.jsx'
import { notifyToast } from '../components/Toast.jsx'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import {
  deleteBibleNote,
  fetchBiblePreference,
  fetchBibleBooks,
  fetchBibleChapter,
  fetchBibleChapters,
  fetchBibleNotes,
  fetchBibleTranslations,
  saveBibleNote,
} from '../services/api.js'
import {
  cacheSyncedBibleNote,
  getCachedBibleNotes,
  mergeCachedBibleNotes,
  queueBibleNote,
  queueBibleNoteDeletion,
  removeCachedBibleNote,
} from '../services/offlineBibleNotes.js'
import '../styles/bible-reader.css'

const safeBibleClasses = new Set([
  'b', 'd', 'li', 'li1', 'li2', 'm', 'mi', 'mt', 'p', 'q', 'q1', 'q2', 'q3',
  'q4', 's', 's1', 's2', 'sp', 'wj', 'verse',
])
const allowedBibleTags = new Set(['DIV', 'SPAN', 'P', 'BR', 'EM', 'STRONG', 'I', 'B', 'SUP', 'SUB'])
const newTestamentBookIds = new Set([
  'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP',
  'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE',
  '1JN', '2JN', '3JN', 'JUD', 'REV',
])
const apocryphaBookIds = new Set([
  'TOB', 'JDT', 'ESG', 'WIS', 'SIR', 'BAR', 'S3Y', 'SUS', 'BEL', 'DAG', '1MA',
  '2MA', '1ES', 'MAN', '2ES', '3MA', '4MA',
])
const testamentOrder = { 'Old Testament': 0, Apocrypha: 1, 'New Testament': 2 }

function verseNumberFromNode(node) {
  if (node.nodeType !== 1 || !node.classList.contains('verse')) return null
  const match = node.id.match(/^V(\d+)$/i)
  return match ? Number(match[1]) : null
}

function renderBibleChildren(nodes, key, selectedVerse, onSelectVerse, notesByVerse) {
  const children = []
  let activeVerse = null
  let verseChildren = []

  function flushVerse() {
    if (activeVerse === null) return
    const verseNumber = activeVerse
    const isSelected = verseNumber === selectedVerse
    const hasNote = Boolean(notesByVerse[verseNumber])
    const noteCount = hasNote
      ? createElement('span', {
        key: `${key}-verse-${verseNumber}-note-count`,
        className: 'bible-verse-note-count',
        role: 'img',
        'aria-label': '1 saved note',
        title: '1 saved note',
      }, '1')
      : null
    const verseButton = createElement('button', {
      key: `${key}-verse-${verseNumber}`,
      type: 'button',
      className: `bible-verse${isSelected ? ' is-selected' : ''}`,
      'aria-pressed': isSelected,
      'data-verse-number': String(verseNumber),
      onClick: () => onSelectVerse(verseNumber),
    }, verseChildren[0], noteCount, ...verseChildren.slice(1))
    children.push(createElement('span', {
      key: `${key}-verse-${verseNumber}-group`,
      className: `bible-verse-group${isSelected ? ' is-selected' : ''}`,
    }, verseButton))
    activeVerse = null
    verseChildren = []
  }

  nodes.forEach((node, index) => {
    const verseNumber = verseNumberFromNode(node)
    if (verseNumber !== null) {
      flushVerse()
      activeVerse = verseNumber
      verseChildren.push(renderBibleNode(
        node,
        `${key}-verse-${verseNumber}-marker`,
        selectedVerse,
        onSelectVerse,
        notesByVerse,
      ))
    } else if (activeVerse !== null) {
      verseChildren.push(renderBibleNode(
        node,
        `${key}-${index}`,
        selectedVerse,
        onSelectVerse,
        notesByVerse,
      ))
    } else {
      children.push(renderBibleNode(
        node,
        `${key}-${index}`,
        selectedVerse,
        onSelectVerse,
        notesByVerse,
      ))
    }
  })

  flushVerse()
  return children
}

function renderBibleNode(node, key, selectedVerse, onSelectVerse, notesByVerse) {
  if (node.nodeType === 3) return node.textContent
  if (node.nodeType !== 1) return null
  if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'SVG', 'FORM'].includes(node.tagName)) return null

  const children = renderBibleChildren(
    Array.from(node.childNodes),
    key,
    selectedVerse,
    onSelectVerse,
    notesByVerse,
  )
  if (!allowedBibleTags.has(node.tagName)) return children

  const className = Array.from(node.classList)
    .filter((name) => safeBibleClasses.has(name))
    .join(' ')
  return createElement(node.tagName.toLowerCase(), {
    key,
    ...(className ? { className } : {}),
  }, ...children)
}

function getChapterContent(html, selectedVerse, onSelectVerse, notesByVerse) {
  if (!html || typeof DOMParser === 'undefined') return []
  const document = new DOMParser().parseFromString(html, 'text/html')
  const main = document.querySelector('.main')
  if (!main) return []

  return Array.from(main.children)
    .filter((element) => !['chapterlabel', 'footnote', 'copyright', 'tnav', 'mt'].some(
      (className) => element.classList.contains(className),
    ))
    .map((element, index) => renderBibleNode(
      element,
      `scripture-${index}`,
      selectedVerse,
      onSelectVerse,
      notesByVerse,
    ))
}

function getChapterVerses(html) {
  if (!html || typeof DOMParser === 'undefined') return []
  const document = new DOMParser().parseFromString(html, 'text/html')
  const numbers = Array.from(document.querySelectorAll('.main .verse'))
    .map((node) => node.id.match(/^V(\d+)$/i))
    .filter(Boolean)
    .map((match) => Number(match[1]))
    .filter((number, index, list) => number > 0 && list.indexOf(number) === index)
  return numbers.map((number) => ({ value: String(number), label: String(number) }))
}

function isNetworkUnavailable(error) {
  return navigator.onLine === false
    || (!error.status && error.message.startsWith('Unable to reach Daystar Connect.'))
}

function toNotesByVerse(items) {
  return Object.fromEntries(items.filter((item) => !item.deleted)
    .map((item) => [item.verseNumber, item.note]))
}

export default function BibleReader({ accessToken, profileId, onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['bible_notes', 'bible_preferences'])
  const [translations, setTranslations] = useState([])
  const [translationId, setTranslationId] = useState('kjv')
  const [preferenceError, setPreferenceError] = useState('')
  const [books, setBooks] = useState([])
  const [bookId, setBookId] = useState('')
  const [chapters, setChapters] = useState([])
  const [chapterId, setChapterId] = useState('')
  const [selectedVerse, setSelectedVerse] = useState(null)
  const [verseScrollRequest, setVerseScrollRequest] = useState(0)
  const [notesByVerse, setNotesByVerse] = useState({})
  const [notesLoading, setNotesLoading] = useState(false)
  const [notesLoadError, setNotesLoadError] = useState('')
  const [notesLoadNotice, setNotesLoadNotice] = useState('')
  const [noteVerse, setNoteVerse] = useState(null)
  const [noteDialogOpen, setNoteDialogOpen] = useState(false)
  const [noteDraft, setNoteDraft] = useState('')
  const [noteError, setNoteError] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [chapter, setChapter] = useState(null)
  const [loadingTranslations, setLoadingTranslations] = useState(true)
  const [loadingBooks, setLoadingBooks] = useState(false)
  const [loadingChapters, setLoadingChapters] = useState(false)
  const [loadingChapter, setLoadingChapter] = useState(false)
  const [error, setError] = useState('')
  const [retryToken, setRetryToken] = useState(0)
  const chapterContentRef = useRef(null)
  const passageControlsRef = useRef(null)
  const translationSelectorRef = useRef(null)
  const [showPassageControlsButton, setShowPassageControlsButton] = useState(false)

  const selectVerse = useCallback((verseNumber) => {
    setSelectedVerse(verseNumber)
    setVerseScrollRequest((request) => request + 1)
  }, [])
  const openNote = useCallback((verseNumber) => {
    selectVerse(verseNumber)
    setNoteVerse(verseNumber)
    setNoteDraft(notesByVerse[verseNumber] ?? '')
    setNoteError('')
    setNoteDialogOpen(true)
  }, [notesByVerse, selectVerse])

  useEffect(() => {
    const controller = new AbortController()
    fetchBibleTranslations({ signal: controller.signal })
      .then((items) => {
        setTranslations(items)
        if (!items.some((item) => item.id === translationId) && items[0]) {
          setTranslationId(items[0].id)
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingTranslations(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!accessToken) return undefined
    const controller = new AbortController()
    fetchBiblePreference(accessToken, { signal: controller.signal })
      .then((preference) => setTranslationId(preference.defaultTranslationId))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setPreferenceError(requestError.message)
      })
    return () => controller.abort()
  }, [accessToken, realtimeRefresh])

  useEffect(() => {
    if (!translationId) return undefined
    const controller = new AbortController()
    setBooks([])
    setBookId('')
    setChapters([])
    setChapterId('')
    setChapter(null)
    setError('')
    setLoadingBooks(true)

    fetchBibleBooks(translationId, { signal: controller.signal })
      .then((items) => {
        setBooks(items)
        setBookId('')
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingBooks(false)
      })
    return () => controller.abort()
  }, [translationId, retryToken])

  useEffect(() => {
    if (!translationId || !bookId) return undefined
    const controller = new AbortController()
    setChapters([])
    setChapterId('')
    setChapter(null)
    setError('')
    setLoadingChapters(true)

    fetchBibleChapters(translationId, bookId, { signal: controller.signal })
      .then((items) => {
        setChapters(items)
        setChapterId(items[0]?.id ?? '')
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingChapters(false)
      })
    return () => controller.abort()
  }, [translationId, bookId, retryToken])

  useEffect(() => {
    if (!translationId || !bookId || !chapterId) return undefined
    const controller = new AbortController()
    setChapter(null)
    setError('')
    setLoadingChapter(true)

    fetchBibleChapter(translationId, bookId, chapterId, { signal: controller.signal })
      .then(setChapter)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingChapter(false)
      })
    return () => controller.abort()
  }, [translationId, bookId, chapterId, retryToken])

  useEffect(() => {
    setNotesByVerse({})
    setNotesLoadError('')
    setNotesLoadNotice('')
    if (!accessToken || !profileId || !translationId || !bookId || !chapterId) {
      setNotesLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setNotesLoading(true)
    fetchBibleNotes({
      translationId,
      bookId,
      chapterId,
      accessToken,
      signal: controller.signal,
    })
      .then(async (items) => {
        let visibleNotes = items
        try {
          visibleNotes = await mergeCachedBibleNotes(profileId, items, {
            translationId,
            bookId,
            chapterId,
          })
        } catch (storageError) {
          if (!controller.signal.aborted) setNotesLoadError(storageError.message)
        }
        if (!controller.signal.aborted) setNotesByVerse(toNotesByVerse(visibleNotes))
      })
      .catch(async (requestError) => {
        if (requestError.name === 'AbortError') return
        if (!isNetworkUnavailable(requestError)) {
          setNotesLoadError(requestError.message)
          return
        }
        try {
          const cachedNotes = await getCachedBibleNotes(profileId, {
            translationId,
            bookId,
            chapterId,
          })
          if (controller.signal.aborted) return
          if (cachedNotes.length) {
            setNotesByVerse(toNotesByVerse(cachedNotes))
            setNotesLoadNotice('Offline: showing notes saved on this device. Pending changes will sync when you are online.')
          } else {
            setNotesLoadError('You are offline and no saved notes for this chapter are available on this device.')
          }
        } catch (storageError) {
          if (!controller.signal.aborted) setNotesLoadError(storageError.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setNotesLoading(false)
      })
    return () => controller.abort()
  }, [accessToken, profileId, realtimeRefresh, translationId, bookId, chapterId])

  useEffect(() => {
    if (!noteDialogOpen || noteVerse === null || notesLoading) return
    setNoteDraft(notesByVerse[noteVerse] ?? '')
  }, [noteDialogOpen, noteVerse, notesLoading, notesByVerse])

  useEffect(() => {
    if (!noteDialogOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setNoteDialogOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [noteDialogOpen])

  useEffect(() => {
    if (selectedVerse === null) return
    const frame = window.requestAnimationFrame(() => {
      const verse = chapterContentRef.current?.querySelector(
        `.bible-verse[data-verse-number="${selectedVerse}"]`,
      )
      verse?.focus({ preventScroll: true })
      verse?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selectedVerse, verseScrollRequest, chapter?.html])

  useEffect(() => {
    const controls = passageControlsRef.current
    if (!controls) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      setShowPassageControlsButton(!entry.isIntersecting)
    })
    observer.observe(controls)
    return () => observer.disconnect()
  }, [])

  const selectedTranslation = translations.find((item) => item.id === translationId)
  const selectedBook = books.find((item) => item.id === bookId)
  const selectedChapter = chapters.find((item) => item.id === chapterId)
  const translationOptions = useMemo(() => translations.map((translation) => ({
    value: translation.id,
    label: `${translation.language} · ${translation.abbreviation}`,
  })), [translations])
  const bookOptions = useMemo(() => books
    .filter((book) => book.id !== 'FRT' && book.id !== 'GLO')
    .map((book) => ({
      value: book.id,
      label: book.name,
      group: apocryphaBookIds.has(book.id)
        ? 'Apocrypha'
        : newTestamentBookIds.has(book.id)
          ? 'New Testament'
          : 'Old Testament',
    }))
    .sort((first, second) => testamentOrder[first.group] - testamentOrder[second.group]),
  [books])
  const chapterOptions = useMemo(() => chapters.map((item) => ({
    value: item.id,
    label: String(item.number),
  })), [chapters])
  const verseOptions = useMemo(() => getChapterVerses(chapter?.html), [chapter?.html])
  const content = useMemo(
    () => getChapterContent(chapter?.html, selectedVerse, selectVerse, notesByVerse),
    [chapter?.html, selectedVerse, selectVerse, notesByVerse],
  )

  async function saveNote() {
    if (!accessToken || !profileId || noteVerse === null) return
    setSavingNote(true)
    setNoteError('')
    const note = {
      translationId,
      bookId,
      chapterId,
      verseNumber: noteVerse,
      note: noteDraft,
    }

    async function saveLocally() {
      await queueBibleNote(profileId, note)
      setNotesByVerse((existing) => ({ ...existing, [noteVerse]: noteDraft }))
      setNoteDialogOpen(false)
      notifyToast('Your note is saved on this device and will sync to your account when you are online.', 'success')
    }

    try {
      if (navigator.onLine === false) {
        await saveLocally()
        return
      }

      const savedNote = await saveBibleNote(note, accessToken)
      setNotesByVerse((existing) => ({ ...existing, [savedNote.verseNumber]: savedNote.note }))
      setNoteDialogOpen(false)
      try {
        await cacheSyncedBibleNote(profileId, savedNote)
      } catch (storageError) {
        notifyToast(`Your note is saved to your account, but an offline copy could not be stored: ${storageError.message}`, 'info')
      }
    } catch (requestError) {
      if (isNetworkUnavailable(requestError)) {
        try {
          await saveLocally()
        } catch (storageError) {
          setNoteError(storageError.message)
        }
      } else {
        setNoteError(requestError.message)
      }
    } finally {
      setSavingNote(false)
    }
  }

  async function removeNote() {
    if (!accessToken || !profileId || noteVerse === null) return
    setSavingNote(true)
    setNoteError('')
    const note = { translationId, bookId, chapterId, verseNumber: noteVerse }

    function removeFromReader() {
      setNotesByVerse((existing) => Object.fromEntries(
        Object.entries(existing).filter(([verse]) => Number(verse) !== noteVerse),
      ))
      setNoteDialogOpen(false)
    }

    try {
      if (navigator.onLine === false) {
        await queueBibleNoteDeletion(profileId, note)
        removeFromReader()
        notifyToast('Your note deletion is saved on this device and will sync when you are online.', 'success')
        return
      }

      await deleteBibleNote({
        ...note,
        accessToken,
      })
      removeFromReader()
      try {
        await removeCachedBibleNote(profileId, note)
      } catch (storageError) {
        notifyToast(`Your note was deleted from your account, but its offline copy could not be removed: ${storageError.message}`, 'info')
      }
    } catch (requestError) {
      if (isNetworkUnavailable(requestError)) {
        try {
          await queueBibleNoteDeletion(profileId, note)
          removeFromReader()
          notifyToast('Your note deletion is saved on this device and will sync when you are online.', 'success')
        } catch (storageError) {
          setNoteError(storageError.message)
        }
      } else {
        setNoteError(requestError.message)
      }
    } finally {
      setSavingNote(false)
    }
  }

  function changeTranslation() {
    translationSelectorRef.current?.click()
    passageControlsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <section className="bible-reader-page">
      <header className="bible-reader-heading">
        <span className="eyebrow">DAYSTAR CONNECT · SCRIPTURE</span>
        <h1>Read the Bible</h1>
        <p>
          Choose a language, translation, book and chapter to begin.{' '}
          {accessToken ? (
            <button
              className="bible-reader-settings-link"
              onClick={() => onNavigate('Settings')}
              type="button"
            >
              Set your default version in Settings
            </button>
          ) : (
            <a href="/app">Sign in to set a personal default version in Settings.</a>
          )}
        </p>
      </header>

      {preferenceError && (
        <p className="bible-reader-preference-warning" role="status">
          Could not load your saved default translation. Using KJV. {preferenceError}
        </p>
      )}
      <div className="bible-reader-controls" ref={passageControlsRef}>
        <label>
          Translation
          <SearchableSelect
            ariaLabel="Translation"
            buttonRef={translationSelectorRef}
            className="bible-reader-select"
            disabled={loadingTranslations || translations.length === 0}
            onChange={(value) => {
              setSelectedVerse(null)
              setTranslationId(value)
            }}
            options={translationOptions}
            placeholder="Choose a translation"
            value={translationId}
          />
        </label>
        <label>
          Book
          <SearchableSelect
            ariaLabel="Book"
            className="bible-reader-select"
            disabled={loadingBooks || books.length === 0}
            onChange={(value) => {
              setSelectedVerse(null)
              setBookId(value)
            }}
            options={bookOptions}
            placeholder="Choose a book"
            value={bookId}
          />
        </label>
        <label>
          Chapter
          <SearchableSelect
            ariaLabel="Chapter"
            className="bible-reader-select"
            disabled={loadingChapters || chapters.length === 0}
            onChange={(value) => {
              setSelectedVerse(null)
              setChapterId(value)
            }}
            options={chapterOptions}
            placeholder="Choose a chapter"
            value={chapterId}
          />
        </label>
        <label>
          Verse
          <SearchableSelect
            ariaLabel="Verse"
            className="bible-reader-select"
            disabled={loadingChapter || verseOptions.length === 0}
            onChange={(value) => selectVerse(Number(value))}
            options={verseOptions}
            placeholder="Choose a verse"
            value={selectedVerse === null ? '' : String(selectedVerse)}
          />
        </label>
      </div>

      <div className="bible-reader-legend">
        <span className="bible-red-letter-sample">Words marked by the source</span>
        <span>Red-letter marking follows the source text; unmarked speech is not guessed.</span>
      </div>

      {!chapter && !error && !loadingTranslations && !loadingBooks && !loadingChapters && !loadingChapter && (
        <section className="bible-reader-empty">
          <div className="bible-reader-illustration" aria-hidden="true">
            <svg viewBox="0 0 220 145" fill="none">
              <path d="M110 42C89 27 63 26 34 35v74c31-8 56-5 76 9 20-14 45-17 76-9V35c-29-9-55-8-76 7Z" fill="#fff" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
              <path d="M110 42v76M48 51c18-4 35-2 51 6M48 68c18-4 35-2 51 6M48 85c18-4 35-2 51 6M172 51c-18-4-35-2-51 6m51 11c-18-4-35-2-51 6m51 11c-18-4-35-2-51 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M110 19v-8m-47 15-6-7m100 7 6-7" stroke="#c89d3c" strokeWidth="3" strokeLinecap="round" />
              <circle cx="110" cy="8" r="3" fill="#c89d3c" />
            </svg>
          </div>
          <div className="bible-reader-empty-copy">
            <span>READY WHEN YOU ARE</span>
            <h2>Open the Bible</h2>
            <p>Choose a book and chapter to start reading. Your default translation is {selectedTranslation?.abbreviation || 'KJV'}.</p>
          </div>
        </section>
      )}

      {error && (
        <div className="bible-reader-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setRetryToken((value) => value + 1)}>Try again</button>
        </div>
      )}
      {(loadingTranslations || loadingBooks || loadingChapters || loadingChapter) && !error && (
        <p className="bible-reader-loading dashboard-loading" role="status">Loading scripture…</p>
      )}

      {chapter && !loadingChapter && (
        <article className="bible-chapter-card">
          <header className="bible-chapter-header">
            <div>
              <span>{selectedTranslation?.language} · {selectedTranslation?.abbreviation}</span>
              <h2>{selectedBook?.name} {selectedChapter?.number}</h2>
            </div>
            <a href={chapter.sourceUrl} target="_blank" rel="noreferrer">View source</a>
          </header>
          <div className="bible-scripture-content" ref={chapterContentRef}>{content}</div>
          <footer className="bible-attribution">
            <p>{chapter.copyright}. {selectedTranslation?.name} is shared under</p>
            <a href={chapter.licenseUrl} target="_blank" rel="noreferrer">{chapter.license}</a>
            <span>Source: <a href={selectedTranslation?.sourceUrl} target="_blank" rel="noreferrer">eBible.org</a></span>
          </footer>
        </article>
      )}

      <details className="bible-more-languages">
        <summary>More requested languages</summary>
        <p>Open editions include Yoruba, Igbo, KJV, ASV and WEB. NIV, AMP and The Message are copyrighted and need authorized licensed access. Hausa editions listed by API.Bible require a server API key. An open-license source has not yet been verified for Efik, Ibibio or Nigerian Pidgin.</p>
      </details>
      {((showPassageControlsButton && selectedBook && selectedChapter) || selectedVerse !== null) && (
        <aside className="bible-passage-jump" aria-label="Current passage shortcuts">
          <button
            aria-label={`Choose a book, chapter, or verse. Current passage: ${selectedBook.name} ${selectedChapter.number}${selectedVerse !== null ? `, verse ${selectedVerse}` : ''}`}
            className="bible-passage-current"
            onClick={() => passageControlsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            type="button"
          >
            <Icon className="bible-passage-current-icon" name="chevron" size={12} />
            <strong>
              {selectedBook.id} {selectedChapter.number}
              {selectedVerse !== null ? `:${selectedVerse}` : ''}
            </strong>
            <span>{selectedTranslation?.abbreviation}</span>
          </button>
          <button
            aria-label="Add note to active verse"
            className="bible-passage-note"
            disabled={selectedVerse === null}
            onClick={() => openNote(selectedVerse)}
            title={selectedVerse === null ? 'Select a verse first' : undefined}
            type="button"
          >
            <Icon name="note" size={14} />
            <span className="bible-passage-button-label">
              Add note
            </span>
          </button>
          <button
            aria-label="Change translation"
            className="bible-passage-translation"
            onClick={changeTranslation}
            type="button"
          >
            <Icon name="bible" size={14} />
            <span className="bible-passage-button-label">Change translation</span>
          </button>
        </aside>
      )}
      {noteDialogOpen && noteVerse !== null && (
        <div
          className="bible-note-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setNoteDialogOpen(false)
          }}
        >
          <section
            aria-labelledby="bible-note-title"
            aria-modal="true"
            className="bible-note-dialog"
            role="dialog"
          >
            <header className="bible-note-header">
              <div>
                <span className="eyebrow">PERSONAL STUDY</span>
                <h2 id="bible-note-title">
                  {selectedBook?.name} {selectedChapter?.number}:{noteVerse}
                </h2>
              </div>
              <button
                aria-label="Close note editor"
                className="bible-note-close"
                onClick={() => setNoteDialogOpen(false)}
                type="button"
              >
                ×
              </button>
            </header>
            {!accessToken ? (
              <div className="bible-note-signin">
                <p>Sign in is required to save notes to your account.</p>
                <a href="/app">Sign in to save notes</a>
              </div>
            ) : (
              <>
                {notesLoading && <p className="bible-note-status dashboard-loading" role="status">Loading your saved note…</p>}
                {notesLoadError && <p className="bible-note-error" role="alert">{notesLoadError}</p>}
                {notesLoadNotice && <p className="bible-note-status" role="status">{notesLoadNotice}</p>}
                {noteError && <p className="bible-note-error" role="alert">{noteError}</p>}
                <label className="bible-note-label" htmlFor="bible-note-draft">Your note</label>
                <textarea
                  disabled={notesLoading || savingNote}
                  id="bible-note-draft"
                  maxLength={3000}
                  onChange={(event) => setNoteDraft(event.target.value)}
                  placeholder="Write a private note about this verse…"
                  value={noteDraft}
                />
                <div className="bible-note-footer">
                  <span>{noteDraft.length}/3000</span>
                  <span>Private to your account; offline changes sync when online</span>
                </div>
                <div className="bible-note-actions">
                  {notesByVerse[noteVerse] && (
                    <button
                      className="bible-note-delete"
                      disabled={savingNote}
                      onClick={removeNote}
                      type="button"
                    >
                      Delete note
                    </button>
                  )}
                  <button
                    className="bible-note-cancel"
                    disabled={savingNote}
                    onClick={() => setNoteDialogOpen(false)}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="bible-note-save"
                    disabled={savingNote || notesLoading || !noteDraft.trim()}
                    onClick={saveNote}
                    type="button"
                  >
                    {savingNote ? 'Saving…' : 'Save note'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </section>
  )
}
