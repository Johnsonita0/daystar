const sessionKey = 'daystar-connect-session'

export function loadSession() {
  const savedSession = sessionStorage.getItem(sessionKey)
  if (!savedSession) return null

  try {
    const session = JSON.parse(savedSession)
    if (session?.accessToken && session?.refreshToken && session?.user?.id) return session
  } catch {
    sessionStorage.removeItem(sessionKey)
    return null
  }

  sessionStorage.removeItem(sessionKey)
  return null
}

export function saveSession(session) {
  sessionStorage.setItem(sessionKey, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(sessionKey)
}
