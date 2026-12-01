import { useEffect } from 'react'
import { useNotifications } from './Toast.jsx'
import { getLocalDateKey, isBirthdayToday } from '../utils/birthdays.js'

export default function BirthdayGreeting({ user, destination }) {
  const { notifyOnce } = useNotifications()
  const today = getLocalDateKey()
  const isBirthday = ['member', 'worker'].includes(user.role)
    && isBirthdayToday(user.birthDate)

  useEffect(() => {
    if (isBirthday) {
      notifyOnce(
        `birthday-wish:${user.id}:${today}`,
        `Happy birthday, ${user.displayName}! The Daystar family is celebrating you today.`,
        'success',
        destination,
      )
    }
  }, [destination, isBirthday, notifyOnce, today, user.displayName, user.id])

  if (!isBirthday) return null

  return (
    <section className="birthday-greeting" aria-labelledby="birthday-greeting-title">
      <span className="birthday-greeting-icon" aria-hidden="true">✦</span>
      <div>
        <span className="eyebrow">A DAYSTAR CELEBRATION</span>
        <h2 id="birthday-greeting-title">Happy birthday, {user.displayName}!</h2>
        <p>Wishing you a joyful year filled with love, peace, and God’s blessings.</p>
      </div>
    </section>
  )
}
