const CACHE_NAME = 'daystar-connect-shell-v33'
const PUBLIC_CONTENT_CACHE = 'daystar-connect-public-v1'
const APP_SHELL = [
  '/',
  '/carol',
  '/manifest.webmanifest',
  '/manifest-admin.webmanifest',
  '/manifest-worker.webmanifest',
  '/manifest-member.webmanifest',
  '/manifest-carol.webmanifest',
  '/manifest-christmas-member.webmanifest',
  '/manifest-christmas-worker.webmanifest',
  '/manifest-christmas-admin.webmanifest',
  '/manifest-christmas-carol.webmanifest',
  '/status-pages.css',
  '/offline.html',
  '/logo/logo%201.png',
  '/logo/logo%202.png',
  '/logo/app-icon-192.png',
  '/logo/app-icon-512.png',
  '/logo/carol-icon-192.png',
  '/logo/carol-icon-512.png',
  '/logo/christmas-app-icon-2026-192.png',
  '/logo/christmas-app-icon-2026-512.png',
]
const CAROL_IMAGES = [
  '/carol/im1.jpg',
  '/carol/im2.jpg',
  '/carol/im3.jpg',
  '/carol/im4.jpg',
  '/carol/im6.jpg',
  '/carol/im7.jpg',
  '/carol/im8.jpg',
  '/carol/im9.jpg',
  '/carol/im10.jpg',
  '/carol/um5.jpg',
  '/carol/im11.png',
  '/carol/im12.jpg',
  '/carol/im13.jpg',
  '/vid/vid1.mp4',
]

async function precacheAppShell() {
  const cache = await caches.open(CACHE_NAME)
  await Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))

  const shellResponse = await cache.match('/')
  if (!shellResponse) throw new Error('The app shell is missing from the offline cache.')

  const html = await shellResponse.text()
  const appAssets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(([, path]) => new URL(path, self.location.origin))
    .filter((url) => url.origin === self.location.origin && /\.(?:js|css)$/.test(url.pathname))
    .map((url) => url.href)

  await Promise.allSettled(
    [...new Set([...appAssets, ...CAROL_IMAGES.filter((url) => !url.endsWith('.mp4'))])]
      .map((url) => cache.add(url)),
  )
}

self.addEventListener('push', (event) => {
  let notification = {}
  try {
    notification = event.data?.json() || {}
  } catch (error) {
    console.error('Device notification payload could not be read:', error)
  }

  const targetUrl = typeof notification.url === 'string' ? notification.url : '/app/'
  const isCarolNotification = /^\/carol(?:\/|$)/.test(targetUrl)
  const now = new Date()
  const isChristmasSeason = now.getMonth() === 11
    || (now.getMonth() === 0 && now.getDate() === 1)
  const icon = isChristmasSeason
    ? '/logo/christmas-app-icon-2026-192.png'
    : (isCarolNotification ? '/logo/carol-icon-192.png' : '/logo/app-icon-192.png')
  event.waitUntil(self.registration.showNotification(
    typeof notification.title === 'string'
      ? notification.title
      : (isCarolNotification ? 'Daystar Carol Service' : 'Daystar Connect'),
    {
      body: typeof notification.body === 'string' ? notification.body : 'You have a new Daystar update.',
      icon,
      badge: icon,
      tag: typeof notification.tag === 'string' ? notification.tag : 'daystar-update',
      renotify: true,
      vibrate: [150, 100, 150],
      requireInteraction: false,
      data: { url: typeof notification.url === 'string' ? notification.url : '/app/' },
    },
  ))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil((async () => {
    let target
    try {
      target = new URL(event.notification.data?.url || '/app/', self.location.origin)
    } catch (error) {
      console.error('Device notification destination is invalid:', error)
      target = new URL('/app/', self.location.origin)
    }
    if (target.origin !== self.location.origin) target = new URL('/app/', self.location.origin)

    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of clients) {
      let clientOrigin
      try {
        clientOrigin = new URL(client.url).origin
      } catch (error) {
        console.error('Open app window URL could not be read:', error)
        continue
      }
      if (clientOrigin !== self.location.origin || !('focus' in client)) continue
      await client.navigate(target.href)
      return client.focus()
    }
    return self.clients.openWindow(target.href)
  })())
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting())
    return
  }
  const message = event.data
  if (message?.type !== 'CACHE_PUBLIC_IMAGES' || !Array.isArray(message.urls)) return

  event.waitUntil((async () => {
    const cache = await caches.open(PUBLIC_CONTENT_CACHE)
    const urls = [...new Set(message.urls)]
    let cached = 0
    let failed = 0

    await Promise.all(urls.map(async (value) => {
      try {
        const url = new URL(value)
        if (url.protocol !== 'https:' && url.origin !== self.location.origin) {
          failed += 1
          return
        }
        const response = await fetch(new Request(url.href, { mode: 'no-cors' }))
        if (!response.ok && response.type !== 'opaque') {
          failed += 1
          return
        }
        await cache.put(url.href, response)
        cached += 1
      } catch {
        failed += 1
      }
    }))

    event.source?.postMessage({
      type: 'PUBLIC_IMAGES_CACHED',
      requestId: message.requestId,
      total: urls.length,
      cached,
      failed,
    })
  })())
})

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAppShell())
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => ![CACHE_NAME, PUBLIC_CONTENT_CACHE].includes(key))
          .map((key) => caches.delete(key)),
      ),
    ),
  )
  self.clients.claim()
})

function isPublicContentRequest(url) {
  if (url.pathname === '/api/v1/bible/translations') return true
  if (/^\/api\/v1\/bible\/translations\/[^/]+\/books(?:\/[^/]+\/chapters(?:\/[^/]+)?)?$/.test(url.pathname)) {
    return true
  }
  return url.pathname === '/api/v1/content'
    && ['devotional', 'sunday_school'].includes(url.searchParams.get('type'))
}

function isExternalImageRequest(request, url) {
  return request.destination === 'image'
    && url.origin !== self.location.origin
    && url.protocol === 'https:'
}

function isAppRoute(pathname) {
  return pathname === '/carol'
    || pathname.startsWith('/carol/')
    || pathname === '/app'
    || pathname.startsWith('/app/')
    || pathname === '/admin'
    || pathname.startsWith('/admin/')
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET') return
  if (request.destination === 'video' || request.headers.has('range')) return

  if (url.origin === self.location.origin && isPublicContentRequest(url)) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          try {
            const cache = await caches.open(PUBLIC_CONTENT_CACHE)
            await cache.put(request, response.clone())
          } catch (error) {
            console.error('Public content could not be cached for offline use:', error)
          }
        }
        return response
      } catch {
        const cached = await caches.match(request)
        if (cached) return cached
        throw new Error('Offline public content is not available.')
      }
    })())
    return
  }

  if (isExternalImageRequest(request, url)) {
    event.respondWith((async () => {
      const cached = await caches.match(request)
      return cached || fetch(request)
    })())
    return
  }

  const isAppAsset =
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.endsWith('.webmanifest')

  if (
    url.origin !== self.location.origin ||
    (!isAppAsset && request.mode !== 'navigate') ||
    url.pathname.startsWith('/api/')
  ) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return response
      }).catch(async () => {
        const cached = await caches.match(request)
        if (cached) return cached
        const appShell = await caches.match('/')
        if (appShell) return appShell
        return caches.match('/offline.html')
      }),
    )
    return
  }

  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok && isAppAsset) {
        const copy = response.clone()
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
      }
      return response
    }).catch(async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      if (request.mode === 'navigate') {
        if (isAppRoute(url.pathname)) {
          const appShell = await caches.match('/')
          if (appShell) return appShell
        }
        const offlinePage = await caches.match('/offline.html')
        if (offlinePage) return offlinePage
      }
      throw new Error('Offline asset unavailable')
    }),
  )
})
