const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

async function request(path, { method = 'GET', body, signal, accessToken } = {}) {
  const headers = {}
  if (body) headers['content-type'] = 'application/json'
  if (accessToken) headers.authorization = `Bearer ${accessToken}`

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    signal,
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    const error = new Error(payload.error || `Request failed with status ${response.status}.`)
    error.status = response.status
    throw error
  }

  return payload.data
}

export function signIn({ identifier, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: { identifier, password },
  })
}

export function fetchSignedInUser(accessToken) {
  return request('/auth/me', { accessToken })
}

export function refreshSession(refreshToken) {
  return request('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  })
}

export function signOut(accessToken) {
  return request('/auth/logout', { method: 'POST', accessToken })
}

export function fetchDashboard({ signal } = {}) {
  return request('/dashboard', { signal })
}

export function fetchAdvertisements({ signal } = {}) {
  return request('/advertisements', { signal })
}

export function fetchBusinesses({ search = '', category = '', signal } = {}) {
  const query = new URLSearchParams()
  if (search.trim()) query.set('search', search.trim())
  if (category && category !== 'All') query.set('category', category)
  const suffix = query.size ? `?${query.toString()}` : ''
  return request(`/businesses${suffix}`, { signal })
}

export function submitBusinessListing({ name, category, description, accessToken }) {
  return request('/business-submissions', {
    method: 'POST',
    body: { name, category, description },
    accessToken,
  })
}

export function fetchAdminDashboard(accessToken, { signal } = {}) {
  return request('/admin/dashboard', { accessToken, signal })
}

export function reviewBusinessAd(id, status, accessToken) {
  return request(`/admin/business-submissions/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}
