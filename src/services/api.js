const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    signal,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('The server returned an invalid response.')
  }

  if (!response.ok) {
    throw new Error(payload.error || `Request failed with status ${response.status}.`)
  }

  return payload.data
}

export function fetchDashboard({ signal } = {}) {
  return request('/dashboard', { signal })
}

export function fetchBusinesses({ search = '', category = '', signal } = {}) {
  const query = new URLSearchParams()
  if (search.trim()) query.set('search', search.trim())
  if (category && category !== 'All') query.set('category', category)
  const suffix = query.size ? `?${query.toString()}` : ''
  return request(`/businesses${suffix}`, { signal })
}

export function submitBusinessListing({ name, category, description }) {
  return request('/business-submissions', {
    method: 'POST',
    body: { name, category, description },
  })
}
