import { useEffect, useState } from 'react'
import useAppDataRefresh from '../hooks/useAppDataRefresh.js'
import { fetchAdminBirthdays } from '../services/api.js'
import { useNotifications } from './Toast.jsx'
import { formatBirthdayDate, getDaysUntilBirthday, getLocalDateKey } from '../utils/birthdays.js'

function millisecondsUntilTomorrow() {
  const now = new Date()
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return tomorrow.getTime() - now.getTime()
}

function cleanBirthdayName(displayName) {
  let name = String(displayName || '').trim()
  name = name.replace(/^E{2,}(?=[A-Za-z])/i, 'E')
  name = name.replace(/\s+(worker|member)$/i, '')
  name = name.replace(/\s{2,}/g, ' ')
  return name
}

export default function AdminBirthdayReminders({ accessToken, onNavigate }) {
  const realtimeRefresh = useAppDataRefresh(['user_profiles'])
  const [birthdays, setBirthdays] = useState([])
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const { notifyOnce } = useNotifications()
  const today = getLocalDateKey()

  useEffect(() => {
    const controller = new AbortController()
    const midnightTimer = window.setTimeout(
      () => setReloadToken((value) => value + 1),
      millisecondsUntilTomorrow(),
    )
    setLoadError('')
    setLoading(true)
    fetchAdminBirthdays(accessToken, { signal: controller.signal })
      .then((members) => {
        const upcoming = members
          .map((member) => ({
            ...member,
            daysUntil: getDaysUntilBirthday(member.birthDate),
          }))
          .filter((member) => member.daysUntil !== null && member.daysUntil <= 7)
          .sort((left, right) => left.daysUntil - right.daysUntil)
        setBirthdays(upcoming)
        upcoming.forEach((member) => {
          notifyOnce(
            `admin-birthday:${member.id}:${today}`,
            member.daysUntil === 0
              ? `Birthday today: ${member.displayName} (${member.role}).`
              : `${member.displayName}'s birthday is in ${member.daysUntil} day${member.daysUntil === 1 ? '' : 's'}.`,
            'info',
            'Overview',
          )
        })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => {
      controller.abort()
      window.clearTimeout(midnightTimer)
    }
  }, [accessToken, notifyOnce, realtimeRefresh, reloadToken, today])

  return (
    <section className="birthday-reminders" aria-labelledby="birthday-reminders-title">
      <header className="birthday-reminders-heading">
        <div>
          <span className="eyebrow">PARISH CARE</span>
          <h2 id="birthday-reminders-title">Upcoming birthdays</h2>
          <p>Daily reminders for the next seven days.</p>
        </div>
        <button className="text-link" onClick={() => onNavigate('Members')} type="button">Manage birthdays</button>
      </header>
      {loadError ? (
        <div className="birthday-reminders-error" role="alert">
          <p>{loadError}</p>
          <button className="text-link" onClick={() => setReloadToken((value) => value + 1)} type="button">Retry</button>
        </div>
      ) : loading ? (
        <p className="birthday-reminders-empty dashboard-loading" role="status">Loading upcoming birthdays…</p>
      ) : birthdays.length ? (
        <ul className="birthday-reminders-list">
          {birthdays.map((member) => (
            <li key={member.id}>
              <span className="birthday-reminder-avatar" aria-hidden="true">
                {cleanBirthdayName(member.displayName)?.[0]?.toUpperCase() || 'D'}
              </span>
              <span className="birthday-reminder-name">
                <strong>{cleanBirthdayName(member.displayName)}</strong>
                <small>{member.role === 'worker' ? 'Worker' : 'Member'}</small>
              </span>
              <span className="birthday-reminder-date" aria-label={
                member.daysUntil === 0
                  ? `Birthday today, ${formatBirthdayDate(member.birthDate)}`
                  : `${member.daysUntil} days until birthday, ${formatBirthdayDate(member.birthDate)}`
              }>
                <strong>{member.daysUntil === 0 ? 'Today' : `In ${member.daysUntil} day${member.daysUntil === 1 ? '' : 's'}`}</strong>
                <small>{formatBirthdayDate(member.birthDate)}</small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="birthday-reminders-empty">No birthdays in the next seven days. Add dates in Members to enable reminders.</p>
      )}
    </section>
  )
}
