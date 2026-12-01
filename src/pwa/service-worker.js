const CACHE_NAME = 'daystar-connect-shell-v3'
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/manifest-admin.webmanifest',
  '/manifest-worker.webmanifest',
  '/manifest-member.webmanifest',
  '/logo/logo%201.png',
  '/logo/logo%202.png',
  '/logo/app-icon-192.png',
  '/logo/app-icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  const isAppAsset =
    request.destination === 'script' ||
    request.destination === 'style' ||
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.endsWith('.webmanifest')

  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    (!isAppAsset && request.mode !== 'navigate') ||
    url.pathname.startsWith('/api/')
  ) return

  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok && isAppAsset) {
        const copy = response.clone()
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
      }
      return response
    }).catch(() =>
      caches.match(request).then((cached) =>
        cached || (request.mode === 'navigate' ? caches.match('/') : Promise.reject(new Error('Offline asset unavailable'))),
      ),
    ),
  )
})
