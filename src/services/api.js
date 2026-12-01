const apiBaseUrl = (
  import.meta.env.PROD
    ? '/api/v1'
    : import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/$/, '')

async function request(path, { method = 'GET', body, signal, accessToken } = {}) {
  const headers = {}
  if (body) headers['content-type'] = 'application/json'
  if (accessToken) headers.authorization = `Bearer ${accessToken}`

  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      signal,
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Unable to reach Daystar Connect. Check your connection and try again.')
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    if (!response.ok) {
      throw new Error(`The API endpoint is unavailable (HTTP ${response.status}). Check the backend deployment.`)
    }
    throw new Error('The API returned an unexpected response. Check the backend deployment.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The API returned invalid JSON. Check the backend deployment.')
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
