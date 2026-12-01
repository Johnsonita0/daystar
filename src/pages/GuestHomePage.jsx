import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import {
  fetchBibleBooks,
  fetchBibleTranslations,
  fetchPublishedContent,
} from '../services/api.js'
import '../styles/guest-home.css'

const guestResources = [
  {
    title: 'Bible',
    description: 'Read open-licensed Yoruba, Igbo and English translations.',
    icon: 'bible',
  },
  {
    title: 'Daily Devotional',
    description: 'Read devotionals published by the Daystar parish team.',
    icon: 'events',
  },
  {
    title: 'Sunday School Lessons',
    description: 'Browse lessons published by the Daystar parish team.',
    icon: 'workspace',
  },
]

function waitForServiceWorkerControl(signal) {
  if (navigator.serviceWorker.controller) {
    return Promise.resolve(navigator.serviceWorker.controller)
  }

  return navigator.serviceWorker.ready.then(() => new Promise((resolve, reject) => {
    let timer
    const cleanup = () => {
      window.clearTimeout(timer)
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
      signal.removeEventListener('abort', onAbort)
    }
    const onControllerChange = () => {
      const worker = navigator.serviceWorker.controller
      if (!worker) return
      cleanup()
      resolve(worker)
    }
    const onAbort = () => {
      cleanup()
      reject(new DOMException('Offline preparation was cancelled.', 'AbortError'))
    }

    if (signal.aborted) {
      onAbort()
      return
    }

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
    signal.addEventListener('abort', onAbort, { once: true })
    timer = window.setTimeout(() => {
      cleanup()
      reject(new Error('Offline preparation could not connect to the service worker.'))
    }, 12000)
    onControllerChange()
  }))
}

function cachePublicImages(worker, urls, signal) {
  const uniqueUrls = [...new Set(urls)]
  if (!uniqueUrls.length) return Promise.resolve({ total: 0, cached: 0, failed: 0 })

  return new Promise((resolve, reject) => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    let timer
    const cleanup = () => {
      window.clearTimeout(timer)
      navigator.serviceWorker.removeEventListener('message', onMessage)
      signal.removeEventListener('abort', onAbort)
    }
    const onMessage = (event) => {
      const result = event.data
      if (result?.type !== 'PUBLIC_IMAGES_CACHED' || result.requestId !== requestId) return
      cleanup()
      resolve(result)
    }
    const onAbort = () => {
      cleanup()
      resolve(null)
    }

    if (signal.aborted) {
      resolve(null)
      return
    }

    navigator.serviceWorker.addEventListener('message', onMessage)
    signal.addEventListener('abort', onAbort, { once: true })
    timer = window.setTimeout(() => {
      cleanup()
      resolve(null)
    }, 90000)

    try {
      worker.postMessage({ type: 'CACHE_PUBLIC_IMAGES', requestId, urls: uniqueUrls })
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}

export default function GuestHomePage({ onNavigate }) {
  const [offlinePrepStatus, setOfflinePrepStatus] = useState('')

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return undefined

    const controller = new AbortController()
    async function prepareGuestResources() {
      try {
        const serviceWorker = await waitForServiceWorkerControl(controller.signal)
        const [translationResult, devotionalResult, lessonResult] = await Promise.allSettled([
          fetchBibleTranslations({ signal: controller.signal }),
          fetchPublishedContent('devotional', { signal: controller.signal }),
          fetchPublishedContent('sunday_school', { signal: controller.signal }),
        ])
        if (controller.signal.aborted) return

        const failures = []
        const translations = translationResult.status === 'fulfilled'
          ? translationResult.value
          : []
        if (translationResult.status === 'rejected') failures.push('Bible translations')

        const publishedResults = [devotionalResult, lessonResult]
        const publishedItems = publishedResults.flatMap((result, index) => {
          if (result.status === 'fulfilled') return result.value
          failures.push(index === 0 ? 'devotionals' : 'Sunday School lessons')
          return []
        })

        const bookResults = await Promise.allSettled(
          translations.map((translation) => fetchBibleBooks(translation.id, {
            signal: controller.signal,
          })),
        )
        if (controller.signal.aborted) return
        if (bookResults.some((result) => result.status === 'rejected')) {
          failures.push('some Bible book lists')
        }

        const imageUrls = publishedItems
          .filter((item) => item.media_type === 'image' && item.media_url)
          .map((item) => item.media_url)
        const imageResult = await cachePublicImages(
          serviceWorker,
          imageUrls,
          controller.signal,
        )
        if (controller.signal.aborted) return

        if (failures.length) {
          setOfflinePrepStatus(`Offline preparation is incomplete: ${failures.join(', ')} could not be cached. Try again while online.`)
        } else if (imageResult === null) {
          setOfflinePrepStatus('Guest text resources are ready. Image caching is still in progress; keep this page open while online.')
        } else if (imageResult.failed) {
          setOfflinePrepStatus(`Guest text resources are ready, but ${imageResult.failed} image(s) could not be cached.`)
        } else {
          setOfflinePrepStatus('Guest resources are ready offline. Bible chapters are cached as you read them.')
        }
      } catch (error) {
        if (error.name !== 'AbortError') setOfflinePrepStatus(error.message)
      }
    }

    if (navigator.onLine) prepareGuestResources()
    else setOfflinePrepStatus('You are offline. Previously prepared guest resources are available on this device.')

    return () => controller.abort()
  }, [])

  return (
    <section className="guest-home-page">
      <header>
        <span className="eyebrow">GUEST ACCESS</span>
        <h1>Welcome to Daystar Connect</h1>
        <p>Explore scripture and parish-published resources without signing in.</p>
      </header>
      <div className="guest-resource-grid">
        {guestResources.map((resource) => (
          <button
            className="guest-resource-card"
            key={resource.title}
            onClick={() => onNavigate(resource.title)}
            type="button"
          >
            <span className="guest-resource-icon"><Icon name={resource.icon} size={21} /></span>
            <strong>{resource.title}</strong>
            <span>{resource.description}</span>
            <span className="guest-resource-link">Open resource <Icon name="arrow" size={14} /></span>
          </button>
        ))}
      </div>
      {offlinePrepStatus && <p className="guest-offline-status" role="status">{offlinePrepStatus}</p>}
      <p className="guest-home-note">
        Some resources may be empty until the parish publishes content. Sign in for your personal parish workspace.
        {' '}<a href="/app">Sign in</a>
      </p>
    </section>
  )
}
