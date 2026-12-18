export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getDisplayName(user) {
  return user?.displayName?.trim() || 'Daystar family'
}

export function getSurname(user) {
  const displayName = getDisplayName(user)
  const nameParts = displayName.split(/\s+/).filter(Boolean)
  return nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0] || 'Daystar family'
}

export function getGreetingName(user) {
  return user?.workerId?.trim()
    || getSurname(user)
}
