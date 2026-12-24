import { useEffect, useState } from 'react'
import { PWA_SERVICE_WORKER_URL } from '../pwa/updateServiceWorker.js'
import Icon from './Icon.jsx'
import {
  fetchPushConfiguration,
  removePushSubscription,
  savePushSubscription,
  sendPushTest,
} from '../services/api.js'

function isStandaloneApp() {
  return ['standalone', 'fullscreen', 'minimal-ui'].some((mode) =>
    window.matchMedia(`(display-mode: ${mode})`).matches,
  ) || navigator.standalone === true
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isAndroidDevice() {
  return /android/i.test(navigator.userAgent)
}

function decodeApplicationServerKey(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  return Uint8Array.from(window.atob(padded), (character) => character.charCodeAt(0))
}

function applicationServerKeyMatches(subscription, publicKey) {
  const existingKey = subscription?.options?.applicationServerKey
  if (!existingKey) return true
  const existingBytes = new Uint8Array(existingKey)
  const currentBytes = decodeApplicationServerKey(publicKey)
  return existingBytes.length === currentBytes.length
    && existingBytes.every((byte, index) => byte === currentBytes[index])
}

export default function PushNotificationSettings({ accessToken, promptOnly = false }) {
  const [configuration, setConfiguration] = useState(null)
  const [enabled, setEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadSettings() {
      try {
        const pushConfiguration = await fetchPushConfiguration({ signal: controller.signal })
        if (!active) return
        setConfiguration(pushConfiguration)

        if (
          pushConfiguration.enabled
          && 'serviceWorker' in navigator
          && 'PushManager' in window
          && 'Notification' in window
          && Notification.permission === 'granted'
        ) {
          await navigator.serviceWorker.register(PWA_SERVICE_WORKER_URL, {
            scope: '/',
            updateViaCache: 'none',
          })
          const registration = await navigator.serviceWorker.ready
          const subscription = await registration.pushManager.getSubscription()
          if (active) {
            setEnabled(Boolean(subscription && applicationServerKeyMatches(subscription, pushConfiguration.publicKey)))
          }
        }
      } catch (requestError) {
        if (requestError.name !== 'AbortError' && active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSettings()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  async function enableNotifications() {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (!configuration?.enabled || !configuration.publicKey) {
        throw new Error('Device notifications are not configured on this server yet.')
      }
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        throw new Error('This browser does not support device notifications.')
      }
      if (isIosDevice() && !isStandaloneApp()) {
        throw new Error('On iPhone or iPad, add Daystar to your Home Screen and open the installed app before enabling notifications.')
      }

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        throw new Error(permission === 'denied'
          ? 'Notifications are blocked in this browser. Allow them in your browser settings to continue.'
          : 'Notification permission was not granted.')
      }

      await navigator.serviceWorker.register(PWA_SERVICE_WORKER_URL, {
        scope: '/',
        updateViaCache: 'none',
      })
      const readyRegistration = await navigator.serviceWorker.ready
      const pushRegistration = readyRegistration
      let subscription = await pushRegistration.pushManager.getSubscription()
      if (subscription && !applicationServerKeyMatches(subscription, configuration.publicKey)) {
        const removed = await subscription.unsubscribe()
        if (!removed) throw new Error('The old device notification subscription could not be replaced.')
        subscription = null
      }
      if (!subscription) {
        subscription = await pushRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeApplicationServerKey(configuration.publicKey),
        })
      }

      await savePushSubscription(subscription.toJSON(), accessToken)
      setEnabled(true)
      setNotice('Device notifications are enabled on this device.')
    } catch (requestError) {
      setError(requestError.message || 'Device notifications could not be enabled.')
    } finally {
      setSaving(false)
    }
  }

  async function disableNotifications() {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const registration = await navigator.serviceWorker.getRegistration('/')
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        await removePushSubscription(subscription.endpoint, accessToken)
        const removed = await subscription.unsubscribe()
        if (!removed) throw new Error('The browser could not remove this device subscription.')
      }

      setEnabled(false)
      setNotice('Device notifications are turned off on this device.')
    } catch (requestError) {
      setError(requestError.message || 'Device notifications could not be disabled.')
    } finally {
      setSaving(false)
    }
  }

  async function testNotifications() {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await sendPushTest(accessToken)
      setNotice(result.sent > 0
        ? 'Test notification sent to this device.'
        : 'No active subscription was found for this device.')
    } catch (requestError) {
      setError(requestError.message || 'The test notification could not be sent.')
    } finally {
      setSaving(false)
    }
  }

  function refreshPermission() {
    setError('')
    setNotice('')
    if (!('Notification' in window)) {
      setError('This browser does not support notifications.')
      return
    }
    setNotice(Notification.permission === 'granted'
      ? 'Notification permission is now allowed. Enable notifications to subscribe this device.'
      : Notification.permission === 'denied'
        ? 'Notifications remain blocked. Open Chrome site settings, find Notifications, and choose Allow.'
        : 'Notification permission is still not decided. Use Enable to request it.')
  }

  const unsupported = !('serviceWorker' in navigator)
    || !('PushManager' in window)
    || !('Notification' in window)

  if (promptOnly) {
    if (loading || !configuration?.enabled || enabled || unsupported) return null

    const permissionBlocked = Notification.permission === 'denied'
    const needsHomeScreenInstall = isIosDevice() && !isStandaloneApp()
    return (
      <aside className="push-notification-prompt" aria-labelledby="push-notification-prompt-title" aria-live="polite">
        <span className="settings-control-icon" aria-hidden="true"><Icon name="bell" size={19} /></span>
        <div className="push-notification-prompt-copy">
          <strong id="push-notification-prompt-title">Turn on Daystar notifications</strong>
          <p>
            {permissionBlocked
              ? 'Notifications are blocked for this site. Allow them in your browser’s site settings to activate alerts.'
              : needsHomeScreenInstall
                ? 'On iPhone or iPad, add Daystar to your Home Screen from Safari, then open the installed app to enable notifications.'
                : 'Get parish announcements, messages, live service alerts and work updates on this device.'}
          </p>
          {error && <span className="push-notification-error" role="alert">{error}</span>}
        </div>
        {!permissionBlocked && !needsHomeScreenInstall && (
          <button
            className="push-notification-action"
            type="button"
            onClick={enableNotifications}
            disabled={saving}
          >
            {saving ? 'Enabling…' : 'Enable'}
          </button>
        )}
        {permissionBlocked && (
          <button
            className="push-notification-action"
            type="button"
            onClick={refreshPermission}
          >
            Check again
          </button>
        )}
      </aside>
    )
  }

  return (
    <div className="settings-control-list push-notification-settings" aria-label="Device notifications">
      <div className="push-notification-row">
        <span className="settings-control-icon"><Icon name="bell" size={19} /></span>
        <span className="settings-control-copy">
          <strong>Device notifications</strong>
          <small className={loading ? 'data-skeleton-inline' : undefined} aria-busy={loading}>
            {loading
              ? 'Checking notification support…'
              : enabled
                ? 'Enabled on this device'
                : configuration?.enabled
                  ? 'Announcements, messages, live services and work updates'
                  : 'Push delivery is not configured on the server'}
          </small>
        </span>
        <button
          className="push-notification-action"
          type="button"
          onClick={enabled ? disableNotifications : enableNotifications}
          disabled={loading || saving || unsupported || !configuration?.enabled}
        >
          {saving ? 'Saving…' : enabled ? 'Turn off' : 'Enable'}
        </button>
        {enabled && (
          <button
            className="push-notification-action"
            type="button"
            onClick={testNotifications}
            disabled={saving}
          >
            Test
          </button>
        )}
      </div>
      {isIosDevice() && !isStandaloneApp() && (
        <p className="push-notification-hint">On iPhone and iPad, install Daystar from Safari’s Share menu before enabling notifications.</p>
      )}
      {isAndroidDevice() && !isStandaloneApp() && (
        <p className="push-notification-hint">Install Daystar from Chrome’s menu, then enable notifications in the installed app to use its Daystar identity. Browser notifications may show Chrome’s icon.</p>
      )}
      {unsupported && <p className="push-notification-hint">This browser does not support push notifications.</p>}
      {error && <p className="push-notification-error" role="alert">{error}</p>}
      {notice && <p className="push-notification-notice" role="status">{notice}</p>}
    </div>
  )
}
