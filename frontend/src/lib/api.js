import { API_URL } from './config'
import { getToken, clearSession } from './session'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// One place for all backend calls: adds the token, parses JSON, and turns errors into ApiError.
// `form` sends FormData (file uploads); `body` sends JSON.
export async function apiFetch(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let payload
  if (form) {
    payload = form
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError('Cannot reach the server. Make sure the backend is running.', 0)
  }

  const data = await response.json().catch(() => ({}))

  // Expired or invalid session: sign out, except when the user is just failing to log in
  if (response.status === 401 && !path.startsWith('/auth/')) {
    clearSession()
    window.location.href = '/'
    throw new ApiError('Your session has expired. Please sign in again.', 401)
  }

  if (!response.ok) {
    throw new ApiError(data.message || 'Something went wrong. Please try again.', response.status)
  }
  return data
}

export const formatDate = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''

export const formatBytes = (bytes) => {
  if (!bytes) return '0 KB'
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
