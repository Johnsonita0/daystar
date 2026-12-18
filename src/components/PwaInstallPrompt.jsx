import { useEffect, useState } from 'react'
import { getPwaProfile } from '../pwa/appConfig.js'
import '../styles/pwa-install.css'

function isStandalone() {
  const displayModes = ['standalone', 'fullscreen', 'minimal-ui']
  return displayModes.some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches)
    || navigator.standalone === true
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export default function PwaInstallPrompt() {
  const [profile, setProfile] = useState(() => getPwaProfile(window.location.pathname))
  const [installEvent, setInstallEvent] = useState(null)
  const [installed, setInstalled] = useState(isStandalone)
  const [dismissed, setDismissed] = useState(() => {
    const currentProfile = getPwaProfile(window.location.pathname)
    return currentProfile
      ? window.localStorage.getItem(`daystar-pwa-dismissed:${currentProfile.name}`) === 'true'
      : false
  })
  const [helpOpen, setHelpOpen] = useState(false)
  const [installError, setInstallError] = useState('')

  useEffect(() => {
    function syncProfile(event) {
      const nextProfile = event.detail ?? getPwaProfile(window.location.pathname)
      setProfile(nextProfile)
      setInstallEvent(null)
      setDismissed(nextProfile
        ? window.localStorage.getItem(`daystar-pwa-dismissed:${nextProfile.name}`) === 'true'
        : false)
      setHelpOpen(false)
      setInstallError('')
      if (nextProfile?.name === 'Daystar Carol Service' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations()
          .then(async (registrations) => {
            await Promise.all(registrations.map((registration) => registration.unregister()))
            if ('caches' in window) {
              const cacheNames = await caches.keys()
              await Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName)))
            }
            if (
              navigator.serviceWorker.controller
              && window.sessionStorage.getItem('daystar-carol-sw-cleared') !== 'true'
            ) {
              window.sessionStorage.setItem('daystar-carol-sw-cleared', 'true')
              window.location.reload()
            }
          })
          .catch((error) => {
            console.error('Old Carol service worker could not be cleared:', error)
          })
        return
      }
      if (nextProfile && import.meta.env.PROD && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('/service-worker.js', { scope: '/', updateViaCache: 'none' })
          .then((registration) => {
            registration.update().catch(() => {})
          })
          .catch((error) => {
            console.error('Service worker registration failed:', error)
          })
      }
    }

    function handleBeforeInstall(event) {
      event.preventDefault()
      setInstallEvent(event)
    }

    function handleInstalled() {
      setInstalled(true)
      setInstallEvent(null)
      setHelpOpen(false)
    }

    window.addEventListener('daystar:pwa-routechange', syncProfile)
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    syncProfile({ detail: getPwaProfile(window.location.pathname) })

    return () => {
      window.removeEventListener('daystar:pwa-routechange', syncProfile)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  async function handleInstall() {
    if (!installEvent) {
      if (isIosDevice()) {
        setHelpOpen(true)
      } else {
        setInstallError('The install prompt is unavailable in this browser right now.')
      }

      function dismissPrompt() {
        if (profile) {
          window.localStorage.setItem(`daystar-pwa-dismissed:${profile.name}`, 'true')
        }
        setDismissed(true)
      }

      const isChristmasSeason = (new Date().getMonth() === 11)
        || (new Date().getMonth() === 0 && new Date().getDate() === 1)
      const installIcon = isChristmasSeason
        ? '/logo/christmas-app-icon-2026-192.png'
        : profile?.name === 'Daystar Carol Service'
          ? '/logo/carol-icon-192.png'
          : '/logo/app-icon-192.png'
      return
    }

    try {
      await installEvent.prompt()
      const choice = await installEvent.userChoice
      setInstallEvent(null)
      if (choice.outcome === 'accepted') setInstalled(true)
    } catch (error) {
      console.error('App installation prompt failed:', error)
      setInstallError('The install prompt could not be opened. Please try again later.')
    }
  }

  if (!profile || installed || dismissed || (!installEvent && !isIosDevice() && !installError)) return null

  return (
    <>
      <aside
        className={`pwa-install-prompt${profile.name === 'Daystar Carol Service' ? ' is-carol-install' : ''}`}
        aria-label={`Install ${profile.name}`}
      >
        <img className="pwa-install-icon" src={installIcon} alt="" />
        <div className="pwa-install-copy">
          <strong>Install {profile.name}</strong>
          <span>Launch Daystar from your Home Screen with its own app name and icon.</span>
          {installError && <span className="pwa-install-error" role="status">{installError}</span>}
        </div>
        <button
          className="pwa-install-action"
          disabled={!installEvent && !isIosDevice()}
          onClick={handleInstall}
          type="button"
        >
          {installEvent || !isIosDevice() ? 'Install app' : 'How to install'}
        </button>
        <button
          className="pwa-install-dismiss"
          onClick={dismissPrompt}
          type="button"
          aria-label="Dismiss install prompt"
        >
          ×
        </button>
      </aside>
      {helpOpen && (
        <div className="pwa-install-backdrop">
          <section className="pwa-install-help" role="dialog" aria-modal="true" aria-labelledby="pwa-install-help-title">
            <button
              className="pwa-install-dismiss"
              onClick={() => setHelpOpen(false)}
              type="button"
              aria-label="Close install instructions"
              autoFocus
            >
              ×
            </button>
            <h2 id="pwa-install-help-title">Install {profile.name}</h2>
            <p>
              Open this page in Safari, tap Share, choose Add to Home Screen, then tap Add.
            </p>
          </section>
        </div>
      )}
    </>
  )
}
