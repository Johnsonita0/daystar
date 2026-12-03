export function formatBirthdayTimestamp(value, now = Date.now()) {
  const timestamp = Date.parse(value)
  if (!Number.isFinite(timestamp)) return 'Date unavailable'

  const ageInSeconds = Math.max(0, Math.floor((now - timestamp) / 1000))
  if (ageInSeconds < 60) return ageInSeconds < 2 ? 'Just now' : `${ageInSeconds} sec ago`

  const ageInMinutes = Math.floor(ageInSeconds / 60)
  if (ageInMinutes < 60) return `${ageInMinutes} min ago`

  const ageInHours = Math.floor(ageInMinutes / 60)
  if (ageInHours < 24) return `${ageInHours} hr ago`

  const ageInDays = Math.floor(ageInHours / 24)
  if (ageInDays < 7) return `${ageInDays} day${ageInDays === 1 ? '' : 's'} ago`

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(timestamp)
}

export const birthdayReactionOptions = [
  { value: 'like', label: 'Like', emoji: '👍' },
  { value: 'love', label: 'Love', emoji: '❤️' },
  { value: 'celebrate', label: 'Celebrate', emoji: '🎉' },
  { value: 'laugh', label: 'Laugh', emoji: '😂' },
  { value: 'support', label: 'Support', emoji: '🙌' },
  { value: 'wow', label: 'Wow', emoji: '😮' },
]
