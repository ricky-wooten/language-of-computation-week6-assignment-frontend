// Shared helper for every call to the backend.
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1'

function errorMessage(body, status) {
  if (typeof body?.detail === 'string') return body.detail
  // Validation errors (422) arrive as a list.
  if (Array.isArray(body?.detail)) {
    return body.detail.map((e) => `${e.loc?.at(-1)}: ${e.msg}`).join('; ')
  }
  return `Request failed (${status})`
}

async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, options)
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error('Cannot reach the backend. Is Docker running?', { cause: error })
  }
  if (response.status === 204) return null
  const body = await response.json().catch(() => null)
  if (!response.ok) throw new Error(errorMessage(body, response.status))
  return body
}

function send(method, path, data) {
  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// Example: api.get('/books', { q: 'Tolkien', limit: 20 })
// Lists come back as { items, total, limit, offset }.
export const api = {
  get(path, params = {}, options) {
    const used = Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    const query = new URLSearchParams(used).toString()
    return request(query ? `${path}?${query}` : path, options)
  },
  post: (path, data) => send('POST', path, data),
  put: (path, data) => send('PUT', path, data),
}

// Reads every page of a list (the backend returns at most 100 items at a time).
export async function getAll(path, params = {}, options) {
  const items = []
  let total
  do {
    const page = await api.get(path, { ...params, limit: 100, offset: items.length }, options)
    if (page.items.length === 0) break
    items.push(...page.items)
    total = page.total
  } while (items.length < total)
  return items
}
