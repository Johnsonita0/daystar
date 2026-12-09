import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import '../styles/toast.css'

let nextToastId = 0
const NotificationsContext = createContext(null)

export default function Toast({ message, type = 'error', onDismiss, duration = 6000 }) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, duration)
    return () => window.clearTimeout(timer)
  }, [duration, message, onDismiss])

  if (!message) return null

  return (
    <div className={`toast toast--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="toast-indicator" aria-hidden="true">{type === 'error' ? '!' : 'i'}</span>
      <p>{message}</p>
      <button type="button" aria-label="Dismiss notification" onClick={onDismiss}>×</button>
    </div>
  )
}

export function notifyToast(message, type = 'error', destination) {
  if (!message) return
  window.dispatchEvent(new CustomEvent('daystar-toast', {
    detail: { id: ++nextToastId, message, type, destination },
  }))
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [notifications, setNotifications] = useState([])
  const currentDestination = useRef('Home')
  const sentNotificationKeys = useRef(new Set())
  const serverNotificationIds = useRef(null)

  const addNotification = useCallback((event) => {
    const notification = {
      ...event.detail,
      destination: event.detail.destination || currentDestination.current,
      createdAt: Date.now(),
      read: false,
      persistent: false,
    }
    setNotifications((current) => [notification, ...current].slice(0, 30))
    setToasts((current) => [...current, notification].slice(-4))
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const markNotificationRead = useCallback((id) => {
    setNotifications((current) => current.map((notification) => notification.id === id
      ? { ...notification, read: true }
      : notification))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
  }, [])

  const replaceServerNotifications = useCallback((serverNotifications) => {
    const items = serverNotifications.map((notification) => ({
      ...notification,
      persistent: true,
    }))
    const knownIds = serverNotificationIds.current
    const newItems = knownIds
      ? items.filter((notification) => !knownIds.has(notification.id))
      : []
    serverNotificationIds.current = new Set(items.map((notification) => notification.id))

    setNotifications((current) => [
      ...items,
      ...current.filter((notification) => !notification.persistent),
    ].sort((left, right) => (
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    )).slice(0, 30))
    if (newItems.length) {
      setToasts((current) => [...current, ...newItems].slice(-4))
    }
  }, [])

  const clearServerNotifications = useCallback(() => {
    serverNotificationIds.current = null
    setNotifications((current) => current.filter((notification) => !notification.persistent))
    setToasts((current) => current.filter((notification) => !notification.persistent))
  }, [])

  const setCurrentDestination = useCallback((destination) => {
    currentDestination.current = destination
  }, [])

  const notifyOnce = useCallback((key, message, type = 'info', destination) => {
    if (sentNotificationKeys.current.has(key)) return
    sentNotificationKeys.current.add(key)
    notifyToast(message, type, destination)
  }, [])

  useEffect(() => {
    function handleOffline() {
      notifyToast('You are offline. Some features may be unavailable.', 'error')
    }
    function handleOnline() {
      notifyToast('Your internet connection has been restored.', 'success')
    }

    window.addEventListener('daystar-toast', addNotification)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    if (navigator.onLine === false) handleOffline()

    return () => {
      window.removeEventListener('daystar-toast', addNotification)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [addNotification])

  const value = useMemo(() => ({
    notifications,
    unreadCount: notifications.filter((notification) => !notification.read).length,
    markNotificationRead,
    markAllNotificationsRead,
    replaceServerNotifications,
    clearServerNotifications,
    setCurrentDestination,
    notifyOnce,
  }), [
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    replaceServerNotifications,
    clearServerNotifications,
    setCurrentDestination,
    notifyOnce,
  ])

  return (
    <NotificationsContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-label="Notifications">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onDismiss={() => dismissToast(toast.id)}
          />
        ))}
      </div>
    </NotificationsContext.Provider>
  )
}

export function useNotifications() {
  const context = useContext(NotificationsContext)
  if (!context) throw new Error('useNotifications must be used within ToastProvider.')
  return context
}
