import { deleteBibleNote, saveBibleNote } from './api.js'

const DATABASE_NAME = 'daystar-connect-offline-v1'
const STORE_NAME = 'bibleNotes'

function openDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Offline note storage is not available in this browser.'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
      store.createIndex('byProfileId', 'profileId')
      store.createIndex(
        'byProfileReference',
        ['profileId', 'translationId', 'bookId', 'chapterId'],
      )
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Offline note storage could not be opened.'))
    request.onblocked = () => reject(new Error('Offline note storage is busy in another tab.'))
  })
}

function runTransaction(mode, action) {
  return openDatabase().then((database) => new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    let result

    transaction.oncomplete = () => {
      database.close()
      resolve(result)
    }
    transaction.onabort = () => {
      database.close()
      reject(transaction.error || new Error('Offline notes could not be saved on this device.'))
    }

    try {
      action(transaction.objectStore(STORE_NAME), (value) => {
        result = value
      })
    } catch (error) {
      transaction.abort()
      database.close()
      reject(error)
    }
  }))
}

function noteId(profileId, note) {
  return [
    profileId,
    note.translationId,
    note.bookId,
    note.chapterId,
    note.verseNumber,
  ].join(':')
}

function referenceKey(profileId, reference) {
  return [profileId, reference.translationId, reference.bookId, reference.chapterId]
}

function makeRecord(profileId, note, changes = {}) {
  return {
    ...note,
    id: noteId(profileId, note),
    profileId,
    updatedAt: note.updatedAt || new Date().toISOString(),
    pendingSync: false,
    deleted: false,
    revision: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ...changes,
  }
}

function getNotesByProfile(profileId, reference) {
  return runTransaction('readonly', (store, setResult) => {
    const index = reference
      ? store.index('byProfileReference')
      : store.index('byProfileId')
    const request = index.getAll(reference ? referenceKey(profileId, reference) : profileId)
    request.onsuccess = () => setResult(request.result)
  })
}

export async function getCachedBibleNotes(profileId, reference) {
  const notes = await getNotesByProfile(profileId, reference)
  return notes.filter((note) => !note.deleted)
}

export async function mergeCachedBibleNotes(profileId, remoteNotes, reference) {
  const notes = Array.isArray(remoteNotes) ? remoteNotes : []

  return runTransaction('readwrite', (store, setResult) => {
    const index = reference
      ? store.index('byProfileReference')
      : store.index('byProfileId')
    const request = index.getAll(reference ? referenceKey(profileId, reference) : profileId)

    request.onsuccess = () => {
      const existing = request.result
      const existingById = new Map(existing.map((note) => [note.id, note]))
      const remoteRecords = notes.map((note) => makeRecord(profileId, note))
      const remoteIds = new Set(remoteRecords.map((note) => note.id))
      const merged = new Map()

      for (const note of existing) {
        if (note.pendingSync) {
          if (!note.deleted) merged.set(note.id, note)
        } else if (!remoteIds.has(note.id)) {
          store.delete(note.id)
        }
      }

      for (const remoteNote of remoteRecords) {
        const localNote = existingById.get(remoteNote.id)
        if (localNote?.pendingSync) continue
        store.put(remoteNote)
        merged.set(remoteNote.id, remoteNote)
      }

      setResult([...merged.values()])
    }
  })
}

export function cacheSyncedBibleNote(profileId, note) {
  const record = makeRecord(profileId, note)
  return runTransaction('readwrite', (store, setResult) => {
    const request = store.get(record.id)
    request.onsuccess = () => {
      const existing = request.result
      if (existing?.pendingSync) {
        setResult(existing)
        return
      }
      store.put(record)
      setResult(record)
    }
  })
}

export function removeCachedBibleNote(profileId, note) {
  const id = noteId(profileId, note)
  return runTransaction('readwrite', (store, setResult) => {
    const request = store.get(id)
    request.onsuccess = () => {
      if (!request.result?.pendingSync) store.delete(id)
      setResult(undefined)
    }
  })
}

export function queueBibleNote(profileId, note) {
  const record = makeRecord(profileId, note, { pendingSync: true })
  return runTransaction('readwrite', (store, setResult) => {
    store.put(record)
    setResult(record)
  })
}

export function queueBibleNoteDeletion(profileId, note) {
  const record = makeRecord(profileId, { ...note, note: '' }, {
    pendingSync: true,
    deleted: true,
  })
  return runTransaction('readwrite', (store, setResult) => {
    store.put(record)
    setResult(record)
  })
}

function removeSyncedBibleNote(profileId, note) {
  return runTransaction('readwrite', (store, setResult) => {
    const id = noteId(profileId, note)
    const request = store.get(id)
    request.onsuccess = () => {
      const existing = request.result
      if (existing?.revision === note.revision && existing.deleted) store.delete(id)
      setResult(undefined)
    }
  })
}

async function acknowledgeSyncedBibleNote(profileId, note) {
  if (note.deleted) {
    await removeSyncedBibleNote(profileId, note)
    return
  }

  await runTransaction('readwrite', (store, setResult) => {
    const request = store.get(note.id)
    request.onsuccess = () => {
      const existing = request.result
      if (existing?.revision === note.revision && !existing.deleted) {
        store.put({ ...existing, pendingSync: false })
      }
      setResult(undefined)
    }
  })
}

export async function syncPendingBibleNotes(profileId, accessToken) {
  const notes = (await getNotesByProfile(profileId))
    .filter((note) => note.pendingSync)
    .sort((first, second) => Date.parse(first.updatedAt) - Date.parse(second.updatedAt))
  let synced = 0
  let firstError

  for (const note of notes) {
    try {
      const reference = {
        translationId: note.translationId,
        bookId: note.bookId,
        chapterId: note.chapterId,
        verseNumber: note.verseNumber,
        accessToken,
      }
      if (note.deleted) {
        await deleteBibleNote(reference)
      } else {
        await saveBibleNote({
          translationId: note.translationId,
          bookId: note.bookId,
          chapterId: note.chapterId,
          verseNumber: note.verseNumber,
          note: note.note,
        }, accessToken)
      }
      await acknowledgeSyncedBibleNote(profileId, note)
      synced += 1
    } catch (error) {
      firstError ||= error
    }
  }

  if (synced && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('daystar-offline-notes-synced', {
      detail: { profileId, count: synced },
    }))
  }
  if (firstError) throw firstError
  return synced
}
