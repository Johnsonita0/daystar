import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import Icon from '../components/Icon.jsx'
import useToastMessages from '../hooks/useToastMessages.js'
import TodayBirthdayCelebrations from '../components/TodayBirthdayCelebrations.jsx'
import AdminBirthdayReminders from '../components/AdminBirthdayReminders.jsx'
import AdminBulkSms from './AdminBulkSms.jsx'
import AdminSeasonalEmail from './AdminSeasonalEmail.jsx'
import RecentBirthdayComments from '../components/RecentBirthdayComments.jsx'
import AdminEvangelismReports from './AdminEvangelismReports.jsx'
import { fetchAdminDashboard, reviewBusinessAd } from '../services/api.js'
import { getDisplayName, getTimeGreeting } from '../utils/greeting.js'
import AdminAds from './AdminAds.jsx'
import AdminContent from './AdminContent.jsx'
import AdminDepartments from './AdminDepartments.jsx'
import AdminLiveStream from './AdminLiveStream.jsx'
import AdminLandingPage from './AdminLandingPage.jsx'
import AdminMembers from './AdminMembers.jsx'
import AdminVisitorPlans from './AdminVisitorPlans.jsx'
import AdminOffering from './AdminOffering.jsx'
import { createMembershipQrCode, downloadMembershipQrFlyer, getMembershipFormUrl } from '../utils/membershipQr.js'
import { createCarolProgrammeQrCode, downloadCarolProgrammeQrFlyer, getCarolProgrammeUrl } from '../utils/carolProgrammeQr.js'
import '../styles/admin-dashboard.css'

function AdminOverviewSkeleton() {
  return (
    <section className="admin-dashboard admin-dashboard-skeleton" role="status" aria-busy="true">
      <span className="admin-skeleton-label">Loading parish overview…</span>
      <div aria-hidden="true">
        <div className="admin-skeleton-banner admin-skeleton-surface" />
        <div className="admin-skeleton-announcement admin-skeleton-surface" />
        <header className="admin-skeleton-welcome">
          <div className="admin-skeleton-welcome-copy">
            <span className="admin-skeleton-line admin-skeleton-eyebrow admin-skeleton-surface" />
            <span className="admin-skeleton-line admin-skeleton-heading admin-skeleton-surface" />
            <span className="admin-skeleton-line admin-skeleton-subheading admin-skeleton-surface" />
          </div>
          <span className="admin-skeleton-workspace admin-skeleton-surface" />
        </header>
        <div className="admin-metrics">
          {[0, 1, 2].map((item) => (
            <div className="admin-metric-card admin-skeleton-metric" key={item}>
              <span className="admin-skeleton-icon admin-skeleton-surface" />
              <div>
                <span className="admin-skeleton-line admin-skeleton-value admin-skeleton-surface" />
                <span className="admin-skeleton-line admin-skeleton-metric-label admin-skeleton-surface" />
              </div>
            </div>
          ))}
        </div>
        <div className="admin-content-grid">
          <section className="admin-queue-section admin-skeleton-panel">
            <div className="admin-skeleton-section-heading">
              <span className="admin-skeleton-line admin-skeleton-subheading admin-skeleton-surface" />
              <span className="admin-skeleton-count admin-skeleton-surface" />
            </div>
            {[0, 1].map((item) => (
              <div className="admin-skeleton-advert" key={item}>
                <span className="admin-skeleton-line admin-skeleton-ad-title admin-skeleton-surface" />
                <span className="admin-skeleton-line admin-skeleton-ad-copy admin-skeleton-surface" />
                <span className="admin-skeleton-line admin-skeleton-ad-copy-short admin-skeleton-surface" />
              </div>
            ))}
          </section>
          <aside className="admin-quick-actions admin-skeleton-panel">
            <span className="admin-skeleton-line admin-skeleton-subheading admin-skeleton-surface" />
            {[0, 1, 2].map((item) => (
              <span className="admin-skeleton-action admin-skeleton-surface" key={item} />
            ))}
          </aside>
        </div>
      </div>
    </section>
  )
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export default function AdminDashboard({
  user,
  accessToken,
  onNavigate,
  menuItems,
  onOpenBirthdayDiscussion,
  section = 'Overview',
}) {
  if (section === 'Offering') return <AdminOffering accessToken={accessToken} />
  if (section === 'Members') return <AdminMembers accessToken={accessToken} user={user} />
  if (section === 'Bulk SMS') return <AdminBulkSms accessToken={accessToken} />
  if (section === 'Seasonal Email') return <AdminSeasonalEmail accessToken={accessToken} />
  if (section === 'Evangelism Reports') return <AdminEvangelismReports accessToken={accessToken} />
  if (section === 'Landing Page') return <AdminLandingPage accessToken={accessToken} />
  if (section === 'Visit Planner') return <AdminVisitorPlans accessToken={accessToken} />
  if (section === 'Departments') return <AdminDepartments accessToken={accessToken} />
  if (section === 'Content' || section === 'Announcements') {
    return <AdminContent accessToken={accessToken} section={section} />
  }
  if (section === 'Live Stream') return <AdminLiveStream accessToken={accessToken} />
  return (
    <AdminOverview
      user={user}
      accessToken={accessToken}
      onNavigate={onNavigate}
      menuItems={menuItems}
      onOpenBirthdayDiscussion={onOpenBirthdayDiscussion}
      section={section}
    />
  )
}

function AdminOverview({
  user,
  accessToken,
  onNavigate,
  menuItems,
  onOpenBirthdayDiscussion,
  section,
}) {
  const realtimeRefresh = useAppDataRefresh([
    'business_submissions',
    'parish_ads',
    'user_profiles',
    'visitor_plans',
  ])
  const [dashboard, setDashboard] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState('')
  const [downloadingMembershipQr, setDownloadingMembershipQr] = useState(false)
  const [membershipQrCode, setMembershipQrCode] = useState('')
  const [downloadingCarolQr, setDownloadingCarolQr] = useState(false)
  const [carolQrCode, setCarolQrCode] = useState('')
  const [carolQrError, setCarolQrError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [period, setPeriod] = useState('month')
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false)
  useToastMessages([
    { key: 'load-error', message: loadError },
    { key: 'action-error', message: actionError },
    { key: 'action-notice', message: notice, type: 'success' },
    { key: 'carol-qr-error', message: carolQrError },
  ])

  useEffect(() => {
    let active = true
    createMembershipQrCode()
      .then((image) => {
        if (active) setMembershipQrCode(image)
      })
      .catch((error) => {
        if (active) setActionError(`The membership QR code could not be created: ${error.message}`)
      })
    createCarolProgrammeQrCode()
      .then((image) => {
        if (active) setCarolQrCode(image)
      })
      .catch((error) => {
        if (active) setCarolQrError(`The Carol programme QR code could not be created: ${error.message}`)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    fetchAdminDashboard(accessToken, { signal: controller.signal, period })
      .then(setDashboard)
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
    return () => controller.abort()
  }, [accessToken, period, realtimeRefresh, reloadToken])

  async function handleReview(advertId, status) {
    setBusyId(advertId)
    setActionError('')
    setNotice('')
    try {
      await reviewBusinessAd(advertId, status, accessToken)
      setNotice(status === 'approved' ? 'Advert approved and added to the Ads Board.' : 'Advert rejected.')
      setReloadToken((token) => token + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyId('')
    }
  }

  async function handleDownloadMembershipQr() {
    setDownloadingMembershipQr(true)
    setActionError('')
    setNotice('')
    try {
      await downloadMembershipQrFlyer()
      setNotice('Membership QR flyer downloaded.')
    } catch (error) {
      setActionError(`The membership QR flyer could not be created: ${error.message}`)
    } finally {
      setDownloadingMembershipQr(false)
    }
  }

  async function handleDownloadCarolQr() {
    setDownloadingCarolQr(true)
    setCarolQrError('')
    setActionError('')
    setNotice('')
    try {
      await downloadCarolProgrammeQrFlyer()
      setNotice('Carol programme QR PDF downloaded.')
    } catch (error) {
      setCarolQrError(`The Carol programme QR PDF could not be created: ${error.message}`)
    } finally {
      setDownloadingCarolQr(false)
    }
  }

  if (loadError) {
    return (
      <section className="admin-load-error">
        <span className="eyebrow">ADMIN WORKSPACE</span>
        <h1>Admin overview is unavailable</h1>
        <button className="button button-primary" onClick={() => setReloadToken((token) => token + 1)}>Try again</button>
      </section>
    )
  }

  if (!dashboard) return <AdminOverviewSkeleton />

  return (
    <div className="admin-dashboard">
      <header className="admin-welcome">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> {section === 'Overview' ? 'PARISH OVERVIEW' : 'BUSINESS ADVERTS'}</span>
          <h1>{section === 'Overview' ? 'Admin Dashboard' : getTimeGreeting()}</h1>
          <p>{section === 'Overview' ? `Welcome back, ${getDisplayName(user)}. Manage, monitor and grow the parish.` : 'Review member submissions before they appear on the Ads Board.'}</p>
        </div>
        {section === 'Overview' && (
          <div className="admin-dashboard-period-menu">
            <button type="button" className="admin-dashboard-period" aria-haspopup="menu" aria-expanded={periodMenuOpen} onClick={() => setPeriodMenuOpen((open) => !open)}>
              {period === 'week' ? 'This week' : period === 'year' ? 'This year' : 'This month'} <span aria-hidden="true">⌄</span>
            </button>
            {periodMenuOpen && (
              <div className="admin-dashboard-period-options" role="menu">
                {[['week', 'This week'], ['month', 'This month'], ['year', 'This year']].map(([value, label]) => (
                  <button
                    type="button"
                    role="menuitem"
                    key={value}
                    onClick={() => {
                      setPeriod(value)
                      setPeriodMenuOpen(false)
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {section === 'Overview' && (
        <button className="admin-dashboard-promo" type="button" onClick={() => onNavigate('Business Ads')}>
          <span className="admin-dashboard-promo-icon" aria-hidden="true"><Icon name="business" size={24} /></span>
          <span>
            <small>MEMBERS BUSINESS</small>
            <strong>Promotion Board</strong>
            <em>Support members · Grow trusted parish businesses</em>
            <b>Manage adverts ›</b>
          </span>
        </button>
      )}

      {section === 'Overview' && <section className="admin-metrics" aria-label="Parish metrics">
        <article className="admin-metric-card">
          <span className="admin-metric-icon"><Icon name="community" size={19} /></span>
          <span className="admin-metric-value">{dashboard.metrics.members.toLocaleString()}</span>
          <span className="admin-metric-label">Active members</span>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon admin-metric-icon-gold"><Icon name="profile" size={19} /></span>
          <span className="admin-metric-value">{dashboard.metrics.workers.toLocaleString()}</span>
          <span className="admin-metric-label">Active attendance</span>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon admin-metric-icon-red"><Icon name="business" size={19} /></span>
          <span className="admin-metric-value">{dashboard.metrics.departments.toLocaleString()}</span>
          <span className="admin-metric-label">Departments</span>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon admin-metric-icon-gold"><Icon name="community" size={19} /></span>
          <span className="admin-metric-value">{dashboard.metrics.newMembers.toLocaleString()}</span>
          <span className="admin-metric-label">New members</span>
        </article>
      </section>}

      {section === 'Overview' && (
        <section className="admin-overview-chart" aria-labelledby="admin-growth-chart-title">
          <header className="admin-section-heading">
            <div><span className="eyebrow">PARISH OVERVIEW</span><h2 id="admin-growth-chart-title">Attendance trend</h2></div>
            <span className="admin-feature-count">{period === 'week' ? 'This week' : period === 'year' ? 'This year' : 'This month'}</span>
          </header>
          <div className="admin-overview-chart-bars">
            {[
              ['Members', dashboard.metrics.members, '#197746'],
              ['Workers', dashboard.metrics.workers, '#74a98a'],
              ['New members', dashboard.metrics.newMembers, '#d8b66a'],
              ['Departments', dashboard.metrics.departments, '#2f5f86'],
            ].map(([label, value, color]) => {
              const max = Math.max(dashboard.metrics.members, dashboard.metrics.workers, dashboard.metrics.newMembers, dashboard.metrics.departments, 1)
              return (
                <div className="admin-overview-chart-item" key={label}>
                  <span>{value.toLocaleString()}</span>
                  <div><i style={{ height: `${Math.max(12, (value / max) * 100)}%`, background: color }} /></div>
                  <small>{label}</small>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <div className={`admin-content-grid${section === 'Overview' ? '' : ' admin-content-grid-full'}`}>
        <section className="admin-queue-section">
          <header className="admin-section-heading">
            <div>
              <span className="eyebrow">NEEDS YOUR ATTENTION</span>
              <h2>Business adverts</h2>
            </div>
            <span className="admin-queue-count">{dashboard.metrics.pendingAds} pending</span>
          </header>

          {dashboard.pendingAds.length ? (
            <div className="admin-advert-list">
              {dashboard.pendingAds.map((advert) => (
                <article className="admin-advert-card" key={advert.id}>
                  <div className="admin-advert-copy">
                    <span className="admin-advert-category">{advert.category}</span>
                    <h3>{advert.title}</h3>
                    <p>{advert.description}</p>
                    <time dateTime={advert.submittedAt}>Submitted {formatDate(advert.submittedAt)}</time>
                  </div>
                  <div className="admin-advert-actions">
                    <button
                      className="button button-primary"
                      onClick={() => handleReview(advert.id, 'approved')}
                      disabled={Boolean(busyId)}
                    >
                      {busyId === advert.id ? 'Saving…' : 'Approve'}
                    </button>
                    <button
                      className="button button-outline"
                      onClick={() => handleReview(advert.id, 'rejected')}
                      disabled={Boolean(busyId)}
                    >
                      Reject
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="admin-empty-queue">
              <span>✓</span>
              <h3>You’re all caught up</h3>
              <p>New business adverts will appear here for review.</p>
            </div>
          )}
        </section>

        {section === 'Overview' && <aside className="admin-quick-actions">
          <span className="eyebrow">QUICK ADMINISTRATION</span>
          <h2>What would you like to do?</h2>
          <div className="admin-membership-qr">
            {membershipQrCode
              ? <img src={membershipQrCode} alt="QR code that opens the Daystar membership form" />
              : <span className="admin-membership-qr-placeholder" role="status">Creating QR code…</span>}
            <div>
              <strong>Membership form</strong>
              <a href={getMembershipFormUrl()} target="_blank" rel="noopener noreferrer">Open application form</a>
            </div>
          </div>
          <div className="admin-membership-qr admin-carol-qr">
            {carolQrCode
              ? <img src={carolQrCode} alt="QR code that opens the Cultural Carol programme" />
              : <span className="admin-membership-qr-placeholder" role="status">Creating QR code…</span>}
            <div>
              <strong>Cultural Carol 2026</strong>
              <a href={getCarolProgrammeUrl()} target="_blank" rel="noopener noreferrer">Open Carol programme</a>
            </div>
          </div>
          {carolQrError && <p className="admin-action-error" role="alert">{carolQrError}</p>}
          <button onClick={handleDownloadCarolQr} disabled={!carolQrCode || downloadingCarolQr}>
            <Icon name="events" size={18} /> {downloadingCarolQr ? 'Preparing Carol QR PDF…' : 'Download Carol programme QR PDF'}
          </button>
          <button onClick={() => onNavigate('Members')}><Icon name="community" size={18} /> Manage members</button>
          <button onClick={handleDownloadMembershipQr} disabled={downloadingMembershipQr}>
            <Icon name="profile" size={18} /> {downloadingMembershipQr ? 'Preparing QR flyer…' : 'Download membership QR flyer'}
          </button>
          <button onClick={() => onNavigate('Announcements')}><Icon name="announcements" size={18} /> Publish announcement</button>
          <button onClick={() => onNavigate('Events')}><Icon name="events" size={18} /> Create event</button>
        </aside>}
      </div>

      {section === 'Overview' && (
        <>
          <TodayBirthdayCelebrations
            accessToken={accessToken}
            onOpenCelebrant={onOpenBirthdayDiscussion}
          />
          <RecentBirthdayComments
            accessToken={accessToken}
            onOpenCelebrant={onOpenBirthdayDiscussion}
          />
          <AdminBirthdayReminders accessToken={accessToken} onNavigate={onNavigate} />
        </>
      )}

      {section === 'Business Ads' && <AdminAds accessToken={accessToken} />}
    </div>
  )
}
