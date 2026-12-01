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

export function fetchAdminMembers({ search = '', limit = 30, accessToken, signal } = {}) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (search.trim()) query.set('search', search.trim())
  return request(`/admin/members?${query}`, { accessToken, signal })
}

export function updateAdminMember(id, changes, accessToken) {
  return request(`/admin/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: changes,
    accessToken,
  })
}

export function fetchAdminDepartments(accessToken, { signal } = {}) {
  return request('/admin/departments', { accessToken, signal })
}

export function createAdminDepartment(department, accessToken) {
  return request('/admin/departments', { method: 'POST', body: department, accessToken })
}

export function assignDepartmentMember(departmentId, profileId, position, accessToken) {
  return request(
    `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'PATCH', body: { position }, accessToken },
  )
}

export function removeDepartmentMember(departmentId, profileId, accessToken) {
  return request(
    `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(profileId)}`,
    { method: 'DELETE', accessToken },
  )
}

export function fetchAdminAds(accessToken, { signal } = {}) {
  return request('/admin/ads', { accessToken, signal })
}

export function createAdminAd(ad, accessToken) {
  return request('/admin/ads', { method: 'POST', body: ad, accessToken })
}

export function updateAdminAdStatus(id, status, accessToken) {
  return request(`/admin/ads/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdminContent(contentType, accessToken, { signal } = {}) {
  const query = contentType ? `?type=${encodeURIComponent(contentType)}` : ''
  return request(`/admin/content${query}`, { accessToken, signal })
}

export function createAdminContent(content, accessToken) {
  return request('/admin/content', { method: 'POST', body: content, accessToken })
}

export function updateAdminContentStatus(id, status, accessToken) {
  return request(`/admin/content/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
    accessToken,
  })
}

export function fetchAdminLiveStream(accessToken, { signal } = {}) {
  return request('/admin/live-stream', { accessToken, signal })
}

export function updateAdminLiveStream(stream, accessToken) {
  return request('/admin/live-stream', { method: 'PATCH', body: stream, accessToken })
}

export function fetchPublishedContent(contentType, { signal } = {}) {
  return request(`/content?type=${encodeURIComponent(contentType)}`, { signal })
}

export function fetchLiveStream({ signal } = {}) {
  return request('/live-stream', { signal })
}
