import { useEffect, useState } from 'react'
import { getPwaProfile } from '../pwa/appConfig.js'
import { PWA_SERVICE_WORKER_URL } from '../pwa/updateServiceWorker.js'
import '../styles/pwa-install.css'

let pendingInstallEvent = null

function captureInstallEvent(event) {
  event.preventDefault()
  pendingInstallEvent = event
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', captureInstallEvent)
}

function isStandalone() {
  const displayModes = ['standalone', 'fullscreen', 'minimal-ui']
  return displayModes.some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches)
    || navigator.standalone === true
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isCarolProfile(profile) {
  return profile?.name === 'Daystar Carol Service'
}

export default function PwaInstallPrompt() {
  const [profile, setProfile] = useState(() => getPwaProfile(window.location.pathname))
  const [installEvent, setInstallEvent] = useState(() => pendingInstallEvent)
  const [installed, setInstalled] = useState(isStandalone)
  const [dismissed, setDismissed] = useState(() => {
    const currentProfile = getPwaProfile(window.location.pathname)
    return currentProfile
      ? window.localStorage.getItem(`daystar-pwa-dismissed:${currentProfile.name}`) === 'true'
      : false
  })
  const [helpOpen, setHelpOpen] = useState(false)
  const [installError, setInstallError] = useState('')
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
    : isCarolProfile(profile)
      ? '/logo/carol-icon-192.png'
      : '/logo/app-icon-192.png'

  useEffect(() => {
    let reloadingForControllerChange = false
    function reloadForUpdatedWorker() {
      if (reloadingForControllerChange) return
      reloadingForControllerChange = true
      window.location.reload()
    }

    function syncProfile(event) {
      const nextProfile = event.detail ?? getPwaProfile(window.location.pathname)
      setProfile(nextProfile)
      setInstallEvent(pendingInstallEvent)
      setDismissed(nextProfile
        ? window.localStorage.getItem(`daystar-pwa-dismissed:${nextProfile.name}`) === 'true'
        : false)
      setHelpOpen(false)
      setInstallError('')
      if (nextProfile && import.meta.env.PROD && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register(PWA_SERVICE_WORKER_URL, { scope: '/', updateViaCache: 'none' })
          .then((registration) => {
            registration.update().catch((error) => {
              console.error('Service worker update check failed:', error)
            })
          })
          .catch((error) => {
            console.error('Service worker registration failed:', error)
          })
      }
    }

    function handleBeforeInstall(event) {
      captureInstallEvent(event)
      setInstallEvent(event)
    }

    function handleInstalled() {
      pendingInstallEvent = null
      setInstalled(true)
      setInstallEvent(null)
      setHelpOpen(false)
    }

    window.addEventListener('daystar:pwa-routechange', syncProfile)
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    navigator.serviceWorker?.addEventListener('controllerchange', reloadForUpdatedWorker)
    syncProfile({ detail: getPwaProfile(window.location.pathname) })

    return () => {
      window.removeEventListener('daystar:pwa-routechange', syncProfile)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
      navigator.serviceWorker?.removeEventListener('controllerchange', reloadForUpdatedWorker)
    }
  }, [])

  async function handleInstall() {
    if (!installEvent) {
      setHelpOpen(true)
      return
    }

    try {
      await installEvent.prompt()
      const choice = await installEvent.userChoice
      pendingInstallEvent = null
      setInstallEvent(null)
      if (choice.outcome === 'accepted') setInstalled(true)
    } catch (error) {
      console.error('App installation prompt failed:', error)
      setInstallError('The install prompt could not be opened. Please try again later.')
    }
  }

  if (!profile || installed || dismissed) return null

  return (
    <>
      <aside
        className={`pwa-install-prompt${isCarolProfile(profile) ? ' is-carol-install' : ''}`}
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
          onClick={handleInstall}
          type="button"
        >
          {installEvent ? 'Install app' : 'How to install'}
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
              {isIosDevice()
                ? 'Open this page in Safari, tap Share, choose Add to Home Screen, then tap Add.'
                : 'Open Chrome’s menu (⋮), choose Install app or Add to Home screen, then confirm.'}
            </p>
          </section>
        </div>
      )}
    </>
  )
}
