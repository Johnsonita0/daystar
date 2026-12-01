export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isBirthdayToday(birthDate, today = new Date()) {
  if (typeof birthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return false
  const birthdayMonthDay = birthDate.slice(5) === '02-29'
    && new Date(today.getFullYear(), 1, 29).getDate() !== 29
    ? '03-01'
    : birthDate.slice(5)
  return birthdayMonthDay === getLocalDateKey(today).slice(5)
}

export function getDaysUntilBirthday(birthDate, today = new Date()) {
  if (typeof birthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null
  const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number)
  const parsedBirthDate = new Date(Date.UTC(birthYear, birthMonth - 1, birthDay))
  if (
    parsedBirthDate.getUTCFullYear() !== birthYear
    || parsedBirthDate.getUTCMonth() !== birthMonth - 1
    || parsedBirthDate.getUTCDate() !== birthDay
  ) return null

  const currentYear = today.getFullYear()
  let nextBirthday = new Date(currentYear, birthMonth - 1, birthDay)
  if (nextBirthday.getMonth() !== birthMonth - 1 || nextBirthday < new Date(currentYear, today.getMonth(), today.getDate())) {
    nextBirthday = new Date(currentYear + 1, birthMonth - 1, birthDay)
  }
  const nextBirthdayOrdinal = Date.UTC(nextBirthday.getFullYear(), nextBirthday.getMonth(), nextBirthday.getDate())
  const todayOrdinal = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((nextBirthdayOrdinal - todayOrdinal) / 86400000)
}

export function formatBirthdayDate(birthDate) {
  if (typeof birthDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return ''
  const [year, month, day] = birthDate.split('-').map(Number)
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long' })
    .format(new Date(year, month - 1, day, 12))
}
