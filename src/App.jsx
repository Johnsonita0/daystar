import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import AppShell, { getNavigationForRole } from './layouts/AppShell.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import BusinessBoard from './pages/BusinessBoard.jsx'
import BirthdayDiscussionPage from './pages/BirthdayDiscussionPage.jsx'
import BibleReader from './pages/BibleReader.jsx'
import BibleNotesPage from './pages/BibleNotesPage.jsx'
import MemberIdCardPage from './pages/MemberIdCardPage.jsx'
import ChangePasswordPage from './pages/ChangePasswordPage.jsx'
import PasswordSetupPage from './pages/PasswordSetupPage.jsx'
import LockScreenPage from './pages/LockScreenPage.jsx'
import LockPinSetupPage from './pages/LockPinSetupPage.jsx'
import GuestHomePage from './pages/GuestHomePage.jsx'
import LiveStreamPage from './pages/LiveStreamPage.jsx'
import MemberApplicationPage from './pages/MemberApplicationPage.jsx'
const MemberProfilePage = lazy(() => import('./pages/MemberProfilePage.jsx'))
import SettingsPage from './pages/SettingsPage.jsx'
import CommunityPage from './pages/CommunityPage.jsx'
import DepartmentManagementPage from './pages/DepartmentManagementPage.jsx'
import DepartmentWorkspacePage from './pages/DepartmentWorkspacePage.jsx'
import WorkerEvangelismReport from './pages/WorkerEvangelismReport.jsx'
import PublishedContentPage from './pages/PublishedContentPage.jsx'
import ServicePhotoGallery from './pages/ServicePhotoGallery.jsx'
import HomePage from './pages/HomePage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import CarolProgramPage from './pages/CarolProgramPage.jsx'
import PwaInstallPrompt from './components/PwaInstallPrompt.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MorePage from './pages/MorePage.jsx'
import OfferingPage from './pages/OfferingPage.jsx'
import SplashPage from './pages/SplashPage.jsx'
import WorkerDashboard from './pages/WorkerDashboard.jsx'
import PrayerRequestsPage from './pages/PrayerRequestsPage.jsx'
import InventoryPage from './pages/InventoryPage.jsx'
import FinancePage from './pages/FinancePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import Icon from './components/Icon.jsx'
import { notifyToast, ToastProvider, useNotifications } from './components/Toast.jsx'
import useToastMessages from './hooks/useToastMessages.js'
import {
  APP_DATA_CHANGED_EVENT,
  FORCE_APP_REFRESH_EVENT,
  forceAppDataRefresh,
  notifyAppDataChanged,
} from './hooks/useAppDataRefresh.js'
import {
  changeFirstPassword,
  fetchAppNotifications,
  fetchRealtimeConfig,
  fetchSignedInUser,
  fetchLockPinStatus,
  requestSignInCode,
  refreshSession,
  signIn,
  signOut,
  startActivitySession,
  heartbeatActivitySession,
  saveLockPin,
  verifySignInCode,
} from './services/api.js'
import { clearSession, loadSession, saveSession } from './services/session.js'
import { syncPendingBibleNotes } from './services/offlineBibleNotes.js'
import LiveStreamPlayerProvider from './components/LiveStreamPlayer.jsx'
import { applyPwaProfile } from './pwa/appConfig.js'
import { isAdminRole } from './utils/roles.js'

const MINIMUM_SPLASH_DURATION_MS = 6500
const IDLE_LOCK_TIMEOUT_MS = 10 * 60 * 1000

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error('Daystar dashboard UI failed:', error)
    const message = `${error?.name || ''} ${error?.message || ''}`
    if (/ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(message)) {
      const recoveryKey = 'daystar-connect-chunk-recovery'
      if (!sessionStorage.getItem(recoveryKey)) {
        sessionStorage.setItem(recoveryKey, '1')
        window.location.reload()
      }
    }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="coming-soon" role="alert">
        <div className="coming-soon-copy">
          <span className="eyebrow">DAYSTAR CONNECT</span>
          <h1>This page could not be opened</h1>
          <p>Your account is safe. Refresh Daystar to reopen your dashboard.</p>
          <button className="button button-primary" type="button" onClick={() => window.location.reload()}>
            Refresh page
          </button>
        </div>
      </main>
    )
  }
}

function PageLoadingSkeleton({ label }) {
  return (
    <section className="page-loading-skeleton" aria-label={label} aria-busy="true">
      <div className="page-loading-skeleton-heading">
        <span className="page-loading-skeleton-line page-loading-skeleton-short" />
        <span className="page-loading-skeleton-line page-loading-skeleton-title" />
        <span className="page-loading-skeleton-line page-loading-skeleton-copy" />
      </div>
      <div className="page-loading-skeleton-panel">
        {[0, 1, 2].map((item) => (
          <span className="page-loading-skeleton-row" key={item}>
            <span className="page-loading-skeleton-icon" />
            <span className="page-loading-skeleton-copy">
              <span className="page-loading-skeleton-line page-loading-skeleton-row-title" />
              <span className="page-loading-skeleton-line page-loading-skeleton-row-copy" />
            </span>
          </span>
        ))}
      </div>
    </section>
  )
}

const pageTitles = {
  Bible: 'Bible',
  Community: 'Community',
  Workspace: 'Workspace',
  'Department Workspace': 'Department workspace',
  'Evangelism Report': 'Evangelism report',
  'Evangelism Reports': 'Evangelism reports',
  Tasks: 'Tasks',
  Schedule: 'Schedule',
  Events: 'Events',
  Announcements: 'Announcements',
  'Business Board': 'Business Board',
  'Business Ads': 'Business Ads',
  Members: 'Members',
  'Bulk SMS': 'Bulk SMS',
  'Seasonal Email': 'Seasonal email',
  'Landing Page': 'Landing page content',
  'Visit Planner': 'Visit planner',
  Departments: 'Departments',
  Content: 'Content',
  Sermons: 'Sermons',
  'Sunday School Lessons': 'Sunday School Lessons',
  'Daily Devotional': 'Daily Devotional',
  'Live Stream': 'Live Stream',
  'My Profile': 'My Profile',
  'Photo Gallery': 'Photo Gallery',
  Notes: 'My Notes',
  'ID Card': 'My ID Card',
  Settings: 'Settings',
  Offering: 'Offering',
  'Department Management': 'Department management',
  'Prayer Requests': 'Prayer requests',
  Inventory: 'Inventory',
  'Income & Expenses': 'Income & expenses',
  'Birthday Discussion': 'Birthday discussion',
}

const guestResourcePages = {
  bible: 'Bible',
  devotional: 'Daily Devotional',
}

const knownRoutes = new Set([
  '/',
  '/register',
  '/worker',
  '/admin',
  '/app',
  '/app/signin',
  '/app/guest',
  '/carol',
  '/app/workers',
  '/setup-password',
])

function normalizePathname(pathname) {
  return pathname.replace(/\/+$/, '') || '/'
}

function isStandalonePwa() {
  const displayModes = ['standalone', 'fullscreen', 'minimal-ui']
  return displayModes.some((mode) => window.matchMedia(`(display-mode: ${mode})`).matches)
    || navigator.standalone === true
}

function getBirthdayCelebrantId(pathname) {
  const match = normalizePathname(pathname).match(
    /^\/(?:app|admin)\/birthdays\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i,
  )
  return match?.[1] || null
}

function isGuestPath(pathname) {
  return normalizePathname(pathname) === '/app/guest'
}

function getInitialPage() {
  if (getBirthdayCelebrantId(window.location.pathname)) return 'Birthday Discussion'
  if (!isGuestPath(window.location.pathname)) return 'Home'
  const resource = new URLSearchParams(window.location.search).get('resource')
  return Object.hasOwn(guestResourcePages, resource)
    ? guestResourcePages[resource]
    : 'Guest Home'
}

function isKnownRoute(pathname) {
  return knownRoutes.has(normalizePathname(pathname))
    || Boolean(getBirthdayCelebrantId(pathname))
}

function ComingSoon({ page, icon, onBack }) {
  return (
    <section className="coming-soon">
      <div className="coming-soon-copy">
        <span className="eyebrow">DAYSTAR CONNECT</span>
        <h1>{pageTitles[page] ?? page}</h1>
        <p>This part of your parish workspace is being prepared. We’re working to bring it to you soon.</p>
        <button className="button button-primary" onClick={onBack}>Back to workspace</button>
      </div>
      <div className="coming-soon-art" aria-hidden="true">
        <span className="coming-soon-art-orbit coming-soon-art-orbit-one" />
        <span className="coming-soon-art-orbit coming-soon-art-orbit-two" />
        <span className="coming-soon-art-spark coming-soon-art-spark-one">✦</span>
        <span className="coming-soon-art-spark coming-soon-art-spark-two">✦</span>
        <span className="coming-soon-art-icon"><Icon name={icon} size={42} /></span>
        <span className="coming-soon-art-caption">COMING SOON</span>
      </div>
    </section>
  )
}

export default function App() {
  const isCarolRoute = normalizePathname(window.location.pathname) === '/carol'

  if (isCarolRoute) {
    return (
      <AppErrorBoundary>
        <>
          <CarolProgramPage />
          <PwaInstallPrompt />
        </>
      </AppErrorBoundary>
    )
  }

  return (
    <ToastProvider>
      <AppErrorBoundary>
        <AppContent />
      </AppErrorBoundary>
      <PwaInstallPrompt />
    </ToastProvider>
  )
}

function AppContent() {
  const [session, setSession] = useState(null)
  const [hasLockPin, setHasLockPin] = useState(false)
  const [isLocked, setIsLocked] = useState(false)
  const [lockPinStatusLoading, setLockPinStatusLoading] = useState(false)
  const [isCheckingSession, setIsCheckingSession] = useState(true)
  const [realtimeStatus, setRealtimeStatus] = useState('connecting')
  const [authNotice, setAuthNotice] = useState('')
  const [activePage, setActivePage] = useState(getInitialPage)
  const [birthdayCelebrantId, setBirthdayCelebrantId] = useState(
    () => getBirthdayCelebrantId(window.location.pathname),
  )
  const [birthdayReturnPage, setBirthdayReturnPage] = useState(null)
  const [isGuest, setIsGuest] = useState(() => isGuestPath(window.location.pathname))
  const [openBusinessRequest, setOpenBusinessRequest] = useState(false)
  const activitySessionIdRef = useRef('')
  const activityPageStartedAtRef = useRef(Date.now())
  const activityLocationRef = useRef({})

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [activePage])

  useEffect(() => {
    if (!session?.accessToken || !session?.user?.id) return undefined
    let stopped = false
    activityPageStartedAtRef.current = Date.now()

    startActivitySession({
      page: activePage,
      pathname: window.location.pathname,
      userAgent: navigator.userAgent,
    }, session.accessToken)
      .then((started) => {
        if (stopped) return
        activitySessionIdRef.current = started.id || ''
      })
      .catch(() => {})

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          activityLocationRef.current = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            label: 'Precise browser location',
          }
        },
        () => {},
        { maximumAge: 10 * 60 * 1000, timeout: 8000 },
      )
    }

    const heartbeat = window.setInterval(() => {
      if (!activitySessionIdRef.current) return
      const now = Date.now()
      const durationSeconds = Math.max(1, Math.round((now - activityPageStartedAtRef.current) / 1000))
      activityPageStartedAtRef.current = now
      heartbeatActivitySession({
        sessionId: activitySessionIdRef.current,
        page: activePage,
        durationSeconds,
        location: activityLocationRef.current,
      }, session.accessToken).catch(() => {})
    }, 30000)

    return () => {
      stopped = true
      window.clearInterval(heartbeat)
    }
  }, [session?.accessToken, session?.user?.id])

  useEffect(() => {
    if (!session?.accessToken || !activitySessionIdRef.current) return
    const now = Date.now()
    const durationSeconds = Math.max(1, Math.round((now - activityPageStartedAtRef.current) / 1000))
    activityPageStartedAtRef.current = now
    heartbeatActivitySession({
      sessionId: activitySessionIdRef.current,
      page: activePage,
      durationSeconds,
      location: activityLocationRef.current,
    }, session.accessToken).catch(() => {})
  }, [activePage])

  useEffect(() => {
    if (!session?.accessToken) return undefined

    function heartbeatVisibleActivity() {
      if (document.visibilityState !== 'visible' || !activitySessionIdRef.current) return
      const now = Date.now()
      const durationSeconds = Math.max(1, Math.round((now - activityPageStartedAtRef.current) / 1000))
      activityPageStartedAtRef.current = now
      heartbeatActivitySession({
        sessionId: activitySessionIdRef.current,
        page: activePage,
        durationSeconds,
        location: activityLocationRef.current,
      }, session.accessToken).catch(() => {})
    }

    function endActivityOnPageExit() {
      if (!activitySessionIdRef.current) return
      const durationSeconds = Math.max(1, Math.round((Date.now() - activityPageStartedAtRef.current) / 1000))
      heartbeatActivitySession({
        sessionId: activitySessionIdRef.current,
        page: activePage,
        durationSeconds,
        ended: true,
        reason: 'page_exit',
        location: activityLocationRef.current,
      }, session.accessToken).catch(() => {})
    }

    document.addEventListener('visibilitychange', heartbeatVisibleActivity)
    window.addEventListener('pagehide', endActivityOnPageExit)
    return () => {
      document.removeEventListener('visibilitychange', heartbeatVisibleActivity)
      window.removeEventListener('pagehide', endActivityOnPageExit)
    }
  }, [session?.accessToken, activePage])
  const {
    setCurrentDestination,
    replaceServerNotifications,
    clearServerNotifications,
  } = useNotifications()
  useToastMessages([{ key: 'auth-notice', message: authNotice }])

  useEffect(() => {
    const userId = session?.user?.id
    const accessToken = session?.accessToken
    if (!userId || !accessToken || session.user.mustChangePassword) {
      clearServerNotifications()
      return undefined
    }

    const controller = new AbortController()
    let active = true
    const refreshNotifications = async () => {
      try {
        const notifications = await fetchAppNotifications(accessToken, { signal: controller.signal })
        if (active) replaceServerNotifications(notifications)
      } catch (error) {
        if (error.name !== 'AbortError' && active) {
          console.error('In-app notifications could not be loaded:', error)
          notifyToast('Your notifications could not be loaded.', 'error')
        }
      }
    }
    const handleDataChanged = (event) => {
      if (!event.detail?.tables || event.detail.tables.includes('app_notifications')) {
        refreshNotifications()
      }
    }

    refreshNotifications()
    window.addEventListener(APP_DATA_CHANGED_EVENT, handleDataChanged)
    window.addEventListener(FORCE_APP_REFRESH_EVENT, refreshNotifications)
    return () => {
      active = false
      controller.abort()
      window.removeEventListener(APP_DATA_CHANGED_EVENT, handleDataChanged)
      window.removeEventListener(FORCE_APP_REFRESH_EVENT, refreshNotifications)
    }
  }, [
    session?.user?.id,
    session?.user?.mustChangePassword,
    session?.accessToken,
    clearServerNotifications,
    replaceServerNotifications,
  ])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    let realtimeClient
    let channel

    fetchRealtimeConfig({ signal: controller.signal })
      .then(async ({ url, anonKey }) => {
        if (!active) return
        const { createClient } = await import('@supabase/supabase-js')
        if (!active) return
        realtimeClient = createClient(url, anonKey)
        channel = realtimeClient
          .channel('daystar-app', { config: { private: false } })
          .on('broadcast', { event: 'data_changed' }, ({ payload }) => notifyAppDataChanged(payload))
          .subscribe((status) => {
            if (active) setRealtimeStatus(status === 'SUBSCRIBED' ? 'connected' : 'unavailable')
          })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Live updates could not be configured:', error)
          if (active) setRealtimeStatus('unavailable')
        }
      })

    return () => {
      active = false
      controller.abort()
      if (channel && realtimeClient) realtimeClient.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    const userId = session?.user?.id
    const accessToken = session?.accessToken
    if (!userId || !accessToken || session.user.mustChangePassword) {
      setHasLockPin(false)
      setLockPinStatusLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setLockPinStatusLoading(true)
    fetchLockPinStatus(accessToken, { signal: controller.signal })
      .then(({ hasPin }) => {
        if (!controller.signal.aborted) {
          setHasLockPin(hasPin)
          if (session?.user?.hasLockPin !== hasPin && session?.user?.id === userId) {
            const updatedSession = { ...session, user: { ...session.user, hasLockPin: hasPin } }
            saveSession(updatedSession)
            setSession(updatedSession)
          }
        }
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setHasLockPin(session?.user?.hasLockPin === true)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLockPinStatusLoading(false)
      })
    return () => controller.abort()
  }, [session?.user?.id, session?.user?.mustChangePassword, session?.accessToken])

  useEffect(() => {
    const userId = session?.user?.id
    if (!userId || !hasLockPin || isLocked || session.user.lockPinRequired || session.user.mustChangePassword) {
      return undefined
    }

    const activityKey = `daystar-connect-last-activity:${userId}`
    let timer
    let lastRecordedActivity = 0

    function checkIdleTime() {
      window.clearTimeout(timer)
      const lastActivity = Number(sessionStorage.getItem(activityKey)) || Date.now()
      const remaining = IDLE_LOCK_TIMEOUT_MS - (Date.now() - lastActivity)
      if (remaining <= 0) {
        setIsLocked(true)
        return
      }
      timer = window.setTimeout(checkIdleTime, remaining)
    }

    function recordActivity() {
      const now = Date.now()
      if (now - lastRecordedActivity < 250) return
      lastRecordedActivity = now
      sessionStorage.setItem(activityKey, String(now))
      checkIdleTime()
    }

    function checkWhenVisible() {
      if (document.visibilityState === 'visible') checkIdleTime()
    }

    if (!sessionStorage.getItem(activityKey)) {
      sessionStorage.setItem(activityKey, String(Date.now()))
    }
    checkIdleTime()
    window.addEventListener('pointerdown', recordActivity, { passive: true })
    window.addEventListener('keydown', recordActivity)
    window.addEventListener('touchstart', recordActivity, { passive: true })
    window.addEventListener('mousemove', recordActivity, { passive: true })
    document.addEventListener('visibilitychange', checkWhenVisible)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', recordActivity)
      window.removeEventListener('keydown', recordActivity)
      window.removeEventListener('touchstart', recordActivity)
      window.removeEventListener('mousemove', recordActivity)
      document.removeEventListener('visibilitychange', checkWhenVisible)
    }
  }, [hasLockPin, isLocked, session?.user?.id, session?.user?.lockPinRequired, session?.user?.mustChangePassword])

  useEffect(() => {
    function refreshWhenAvailable() {
      if (navigator.onLine !== false && document.visibilityState === 'visible') {
        notifyAppDataChanged()
      }
    }

    window.addEventListener('focus', refreshWhenAvailable)
    window.addEventListener('online', refreshWhenAvailable)
    document.addEventListener('visibilitychange', refreshWhenAvailable)
    return () => {
      window.removeEventListener('focus', refreshWhenAvailable)
      window.removeEventListener('online', refreshWhenAvailable)
      document.removeEventListener('visibilitychange', refreshWhenAvailable)
    }
  }, [])

  useEffect(() => {
    setCurrentDestination(activePage)
  }, [activePage, setCurrentDestination])

  useEffect(() => {
    const profileId = session?.user?.id
    const accessToken = session?.accessToken
    if (!profileId || !accessToken || !globalThis.indexedDB) return undefined

    let active = true
    let syncing = false
    let lastFailure = ''
    async function syncNotes() {
      if (!active || syncing || navigator.onLine === false) return
      syncing = true
      try {
        const syncedCount = await syncPendingBibleNotes(profileId, accessToken)
        lastFailure = ''
        if (active && syncedCount > 0) {
          notifyToast(`${syncedCount} offline Bible note change(s) synced to your account.`, 'success')
        }
      } catch (error) {
        if (active && error.message !== lastFailure) {
          lastFailure = error.message
          notifyToast(`Offline Bible notes could not sync: ${error.message}`, 'error')
        }
      } finally {
        syncing = false
      }
    }

    function syncWhenVisible() {
      if (document.visibilityState === 'visible') syncNotes()
    }

    window.addEventListener('online', syncNotes)
    window.addEventListener('focus', syncNotes)
    document.addEventListener('visibilitychange', syncWhenVisible)
    syncNotes()
    return () => {
      active = false
      window.removeEventListener('online', syncNotes)
      window.removeEventListener('focus', syncNotes)
      document.removeEventListener('visibilitychange', syncWhenVisible)
    }
  }, [session?.user?.id, session?.accessToken])

  useEffect(() => {
    let active = true
    let loadingTimer
    const loadingStartedAt = Date.now()
    const guestPath = isGuestPath(window.location.pathname)
    const knownRoute = isKnownRoute(window.location.pathname)
    const standalonePwa = isStandalonePwa()
    const savedSession = guestPath || !knownRoute ? null : loadSession()
    const showLoadingSplash = (window.location.pathname !== '/' || standalonePwa)
      && !guestPath
      && Boolean(savedSession)

    async function restoreSession() {
      try {
        if (!savedSession) return

        let currentSession = savedSession
        let user
        try {
          user = await fetchSignedInUser(currentSession.accessToken)
        } catch (error) {
          if (error.status !== 401 || !currentSession.refreshToken) throw error
          currentSession = await refreshSession(currentSession.refreshToken)
          user = currentSession.user
        }

        if (active) {
          currentSession = { ...currentSession, user }
          saveSession(currentSession)
          setSession(currentSession)
        }
      } catch (error) {
        const networkUnavailable = navigator.onLine === false
          || (!error.status && error.message.startsWith('Unable to reach Daystar Connect.'))
        if (networkUnavailable && savedSession?.user?.id) {
          if (active) {
            setSession(savedSession)
            notifyToast('You are offline. Your saved workspace is available, and offline Bible note changes will sync when you reconnect.', 'info')
          }
          return
        }
        if (error.status === 401 || error.status === 403) clearSession()
        if (active) setAuthNotice(error.message)
      } finally {
        const remainingLoadingTime = Math.max(
          0,
          showLoadingSplash ? MINIMUM_SPLASH_DURATION_MS - (Date.now() - loadingStartedAt) : 0,
        )
        loadingTimer = window.setTimeout(() => {
          if (active) setIsCheckingSession(false)
        }, remainingLoadingTime)
      }
    }

    restoreSession()
    return () => {
      active = false
      window.clearTimeout(loadingTimer)
    }
  }, [])

  useEffect(() => {
    if (session?.user?.role) {
      if (!isKnownRoute(window.location.pathname)) return
      if (session.user.mustChangePassword) return
      const celebrantId = getBirthdayCelebrantId(window.location.pathname)
      if (celebrantId) {
        setBirthdayCelebrantId(celebrantId)
        setActivePage('Birthday Discussion')
        return
      }
      setBirthdayCelebrantId(null)
      setActivePage(getNavigationForRole(session.user.role).homePage)
      const basePath = isAdminRole(session.user.role)
        ? '/admin/'
        : session.user.role === 'worker'
          ? '/app/workers/'
          : '/app/'
      if (window.location.pathname !== basePath) {
        window.history.replaceState(null, '', basePath)
        applyPwaProfile(basePath)
      }
    }
  }, [session?.user?.id, session?.user?.role])

  useEffect(() => {
    function syncBirthdayRoute() {
      const celebrantId = getBirthdayCelebrantId(window.location.pathname)
      if (celebrantId) {
        setBirthdayCelebrantId(celebrantId)
        setActivePage('Birthday Discussion')
      } else if (activePage === 'Birthday Discussion') {
        setBirthdayCelebrantId(null)
        setActivePage(birthdayReturnPage || getNavigationForRole(session?.user?.role).homePage)
        setBirthdayReturnPage(null)
      }
    }
    window.addEventListener('popstate', syncBirthdayRoute)
    return () => window.removeEventListener('popstate', syncBirthdayRoute)
  }, [activePage, birthdayReturnPage, session?.user?.role])

  async function handleSignIn(credentials) {
    setAuthNotice('')
    const newSession = await signIn(credentials)
    saveSession(newSession)
    setSession(newSession)
  }

  async function handleSignInCodeRequest(identifier) {
    setAuthNotice('')
    return requestSignInCode(identifier)
  }

  async function handleSignInCodeVerification(identifier, code) {
    setAuthNotice('')
    const newSession = await verifySignInCode(identifier, code)
    saveSession(newSession)
    setSession(newSession)
  }

  async function handlePasswordChange(newPassword) {
    const updatedUser = await changeFirstPassword(newPassword, session.accessToken)
    const updatedSession = {
      ...session,
      user: { ...session.user, ...updatedUser },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
    setIsLocked(false)
    notifyToast(
      updatedUser.emailNotification?.sent === false
        ? 'Your password was updated, but the email notification could not be sent.'
        : 'Your password has been updated.',
      updatedUser.emailNotification?.sent === false ? 'info' : 'success',
    )
  }

  async function handleCreateLockPin(pin) {
    const saved = await saveLockPin(pin, '', session.accessToken)
    const updatedSession = {
      ...session,
      user: { ...session.user, lockPinRequired: false, hasLockPin: saved.hasPin },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
    setHasLockPin(saved.hasPin)
    setIsLocked(false)
    sessionStorage.setItem(`daystar-connect-last-activity:${session.user.id}`, String(Date.now()))
    if (!isAdminRole(session.user.role)) setActivePage('My Profile')
    notifyToast('Your lock PIN has been created.', 'success')
  }

  function handleLockPinUpdated(hasPin) {
    setHasLockPin(hasPin)
    if (!session) return
    const updatedSession = {
      ...session,
      user: { ...session.user, lockPinRequired: false, hasLockPin: hasPin },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
  }

  function handleUnlock() {
    if (session?.user?.id) {
      sessionStorage.setItem(`daystar-connect-last-activity:${session.user.id}`, String(Date.now()))
    }
    setIsLocked(false)
  }

  function handleProfileUpdate(avatarUrl) {
    const updatedSession = {
      ...session,
      user: { ...session.user, avatarUrl },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
  }

  function handleBirthdayUpdate(birthDate) {
    const updatedSession = {
      ...session,
      user: { ...session.user, birthDate },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
  }

  function handleBirthdayPhotoUpdate(birthdayPhotoUrl) {
    const updatedSession = {
      ...session,
      user: { ...session.user, birthdayPhotoUrl },
    }
    saveSession(updatedSession)
    setSession(updatedSession)
  }

  async function handleSignOut() {
    const accessToken = session?.accessToken
    if (accessToken && activitySessionIdRef.current) {
      const durationSeconds = Math.max(1, Math.round((Date.now() - activityPageStartedAtRef.current) / 1000))
      try {
        await heartbeatActivitySession({
          sessionId: activitySessionIdRef.current,
          page: activePage,
          durationSeconds,
          ended: true,
          reason: 'logoff',
          location: activityLocationRef.current,
        }, accessToken)
      } catch {}
      activitySessionIdRef.current = ''
    }
    if (session?.user?.id) sessionStorage.removeItem(`daystar-connect-last-activity:${session.user.id}`)
    clearSession()
    setSession(null)
    setHasLockPin(false)
    setIsLocked(false)
    setIsGuest(false)
    setActivePage('Home')
    setAuthNotice('')
    window.history.replaceState(null, '', '/')
    applyPwaProfile('/')

    if (accessToken) {
      try {
        await signOut(accessToken)
      } catch (error) {
        setAuthNotice(`This device is signed out, but other devices may still be signed in: ${error.message}`)
      }
    }
  }

  function handleEnterGuest() {
    setAuthNotice('')
    setIsGuest(true)
    setActivePage('Guest Home')
    window.history.replaceState(null, '', '/app/guest')
    applyPwaProfile('/app/guest')
  }

  const currentPath = window.location.pathname
  const standalonePwa = isStandalonePwa()

  if (normalizePathname(currentPath) === '/setup-password') return <PasswordSetupPage />
  if (!isKnownRoute(currentPath)) return <NotFoundPage />

  if (isCheckingSession && (currentPath !== '/' || standalonePwa) && !isGuest) {
    return <SplashPage isLoading />
  }

  if (session && lockPinStatusLoading && !session.user.mustChangePassword) {
    return <SplashPage isLoading />
  }

  if (!session && !isGuest) {
    if (currentPath === '/register') return <MemberApplicationPage />
    const isAdminPath = currentPath === '/admin' || currentPath.startsWith('/admin/')
    const isAppPath = currentPath === '/app' || currentPath.startsWith('/app/')
    if (isAdminPath || isAppPath || (standalonePwa && currentPath === '/')) {
      return (
        <LoginPage
          onSignIn={handleSignIn}
          onRequestCode={handleSignInCodeRequest}
          onVerifyCode={handleSignInCodeVerification}
          onEnterGuest={handleEnterGuest}
          showBack={!standalonePwa}
          onBack={() => {
            window.history.replaceState(null, '', '/')
            applyPwaProfile('/')
          }}
        />
      )
    }
    return (
      <LandingPage onApply={() => { window.location.href = '/register' }} />
    )
  }

  const user = session?.user ?? {
    id: 'guest',
    displayName: 'Guest',
    role: 'guest',
  }
  const accessToken = session?.accessToken
  function openBirthdayDiscussion(celebrantId) {
    const basePath = isAdminRole(user.role) ? '/admin' : '/app'
    if (!getBirthdayCelebrantId(`${basePath}/birthdays/${celebrantId}`)) return
    setBirthdayReturnPage(activePage)
    setBirthdayCelebrantId(celebrantId)
    setActivePage('Birthday Discussion')
    window.history.pushState(null, '', `${basePath}/birthdays/${celebrantId}`)
  }

  if (user.mustChangePassword) {
    return <ChangePasswordPage onChangePassword={handlePasswordChange} onSignOut={handleSignOut} />
  }
  if (user.lockPinRequired) {
    return <LockPinSetupPage user={user} onSavePin={handleCreateLockPin} onSignOut={handleSignOut} />
  }
  if (isLocked && hasLockPin) {
    return <LockScreenPage user={user} accessToken={accessToken} onUnlock={handleUnlock} onSignOut={handleSignOut} />
  }
  const navigation = getNavigationForRole(user.role)
  const menuItems = [...navigation.primary, ...navigation.more]
  const activeMenuIcon = [...navigation.primary, ...navigation.more]
    .find((item) => item.label === activePage)?.icon || 'workspace'
  const onNavigate = (page, options = {}) => {
    setOpenBusinessRequest(page === 'Business Board' && options.openRequestForm === true)
    if (getBirthdayCelebrantId(window.location.pathname)) {
      const basePath = isAdminRole(user.role)
        ? '/admin/'
        : user.role === 'worker'
          ? '/app/workers/'
          : '/app/'
      window.history.replaceState(null, '', basePath)
      applyPwaProfile(basePath)
      setBirthdayCelebrantId(null)
    }
    setActivePage(page)
  }
  const contentTypeByPage = {
    Announcements: 'announcement',
    Sermons: 'sermon',
    'Sunday School Lessons': 'sunday_school',
    'Daily Devotional': 'devotional',
  }

  let page
  if (activePage === 'Community' && user.role !== 'guest') {
    page = (
      <CommunityPage
        accessToken={accessToken}
        user={user}
        onOpenBirthdayDiscussion={openBirthdayDiscussion}
      />
    )
  } else if (activePage === 'Birthday Discussion' && birthdayCelebrantId && user.role !== 'guest') {
    page = (
      <BirthdayDiscussionPage
        key={birthdayCelebrantId}
        celebrantId={birthdayCelebrantId}
        accessToken={accessToken}
        user={user}
        onBack={() => {
          const returnPage = birthdayReturnPage || navigation.homePage
          setBirthdayReturnPage(null)
          onNavigate(returnPage)
        }}
      />
    )
  } else if (activePage === 'Settings' && user.role !== 'guest') {
    page = (
      <Suspense fallback={<PageLoadingSkeleton label="Loading settings" />}>
        <SettingsPage
          accessToken={accessToken}
          isAdmin={isAdminRole(user.role)}
          onLockPinUpdated={handleLockPinUpdated}
        />
      </Suspense>
    )
  } else if (activePage === 'Notes' && user.role !== 'guest') {
    page = <BibleNotesPage accessToken={accessToken} profileId={user.id} />
  } else if (activePage === 'ID Card' && user.role !== 'guest') {
    page = <MemberIdCardPage accessToken={accessToken} />
  } else if (activePage === 'Bible') {
    page = <BibleReader accessToken={accessToken} profileId={user.id} onNavigate={onNavigate} />
  } else if (user.role === 'guest' && activePage === 'Guest Home') {
    page = <GuestHomePage onNavigate={onNavigate} />
  } else if (user.role === 'guest' && contentTypeByPage[activePage]) {
    page = <PublishedContentPage contentType={contentTypeByPage[activePage]} title={activePage} />
  } else if (activePage === 'More') {
    page = (
      <MorePage
        items={navigation.more}
        user={user}
        onNavigate={onNavigate}
      />
    )
  } else if (activePage === 'Offering') {
    page = isAdminRole(user.role)
      ? <AdminDashboard user={user} accessToken={accessToken} onNavigate={onNavigate} menuItems={menuItems} onOpenBirthdayDiscussion={openBirthdayDiscussion} section="Offering" />
      : <OfferingPage accessToken={accessToken} />
  } else if (activePage === 'Department Management' && ['member', 'worker'].includes(user.role)) {
    page = <DepartmentManagementPage accessToken={accessToken} />
  } else if (activePage === 'Department Workspace' && ['member', 'worker'].includes(user.role)) {
    page = <DepartmentWorkspacePage accessToken={accessToken} onNavigate={onNavigate} />
  } else if (activePage === 'Prayer Requests' && ['member', 'worker', 'admin'].includes(user.role)) {
    page = <PrayerRequestsPage accessToken={accessToken} user={user} />
  } else if (activePage === 'Evangelism Report' && user.role === 'worker') {
    page = <WorkerEvangelismReport accessToken={accessToken} />
  } else if (activePage === 'My Profile') {
    page = (
      <Suspense fallback={<PageLoadingSkeleton label="Loading profile" />}>
        <MemberProfilePage
          user={user}
          accessToken={accessToken}
          onProfileUpdated={handleProfileUpdate}
          onBirthdayUpdated={handleBirthdayUpdate}
          onBirthdayPhotoUpdated={handleBirthdayPhotoUpdate}
        />
      </Suspense>
    )
  } else if (activePage === 'Inventory' && ['worker', 'admin', 'pastoral_team'].includes(user.role)) {
    page = <InventoryPage user={user} accessToken={accessToken} />
  } else if (activePage === 'Income & Expenses' && isAdminRole(user.role)) {
    page = <FinancePage accessToken={accessToken} />
  } else if (activePage === 'Photo Gallery') {
    page = <ServicePhotoGallery accessToken={accessToken} />
  } else if (['Sunday School Lessons', 'Daily Devotional'].includes(activePage)) {
    const homePage = isAdminRole(user.role)
      ? 'Overview'
      : user.role === 'worker'
        ? 'Workspace'
        : 'Home'
    page = <ComingSoon page={activePage} icon={activeMenuIcon} onBack={() => onNavigate(homePage)} />
  } else if (isAdminRole(user.role)) {
    if (['Overview', 'Business Ads', 'Members', 'Bulk SMS', 'Seasonal Email', 'Departments', 'Evangelism Reports', 'Content', 'Announcements', 'Live Stream', 'Landing Page', 'Visit Planner'].includes(activePage)) {
      page = (
        <AdminDashboard
          user={user}
          accessToken={accessToken}
          onNavigate={onNavigate}
          onOpenBirthdayDiscussion={openBirthdayDiscussion}
          menuItems={menuItems}
          section={activePage}
        />
      )
    } else if (contentTypeByPage[activePage]) {
      page = <PublishedContentPage contentType={contentTypeByPage[activePage]} title={activePage} />
    } else {
      page = <ComingSoon page={activePage} icon={activeMenuIcon} onBack={() => onNavigate('Overview')} />
    }
  } else if (activePage === 'Live Stream') {
    page = <LiveStreamPage />
  } else if (contentTypeByPage[activePage]) {
    page = <PublishedContentPage contentType={contentTypeByPage[activePage]} title={activePage} />
  } else if (user.role === 'worker') {
    page = activePage === 'Workspace'
      ? <WorkerDashboard user={user} accessToken={accessToken} menuItems={menuItems} onNavigate={onNavigate} onOpenBirthdayDiscussion={openBirthdayDiscussion} />
      : <ComingSoon page={activePage} icon={activeMenuIcon} onBack={() => onNavigate('Workspace')} />
  } else if (activePage === 'Home') {
    page = <HomePage user={user} accessToken={accessToken} onNavigate={onNavigate} onOpenBirthdayDiscussion={openBirthdayDiscussion} menuItems={menuItems} />
  } else if (activePage === 'Business Board') {
    page = <BusinessBoard accessToken={accessToken} openRequestForm={openBusinessRequest} />
  } else {
    page = <ComingSoon page={activePage} icon={activeMenuIcon} onBack={() => onNavigate('Home')} />
  }

  return (
    <LiveStreamPlayerProvider onNavigate={onNavigate} accessToken={accessToken} user={user}>
      <AppShell
        activePage={activePage}
        accessToken={accessToken}
        onNavigate={onNavigate}
        onSignOut={handleSignOut}
        onRefresh={forceAppDataRefresh}
        realtimeStatus={realtimeStatus}
        user={user}
      >
        {page}
      </AppShell>
    </LiveStreamPlayerProvider>
  )
}
