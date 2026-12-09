const API_BASE_URL = '/api'
const TOKEN_STORAGE_KEY = 'psp_api_token'

export class ApiError extends Error {
  constructor(message, status, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
    this.errors = payload?.errors ?? null
  }
}

function getStorage() {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function getToken() {
  const storage = getStorage()
  if (!storage) return null
  try {
    return storage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  const storage = getStorage()
  if (!storage || !token) return
  try {
    storage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Token tetap tersedia di memori selama sesi berjalan.
  }
}

export function clearToken() {
  const storage = getStorage()
  if (!storage) return
  try {
    storage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Abaikan kegagalan penyimpanan lokal.
  }
}

function normalizePath(path) {
  if (!path) return ''
  return path.startsWith('/') ? path : `/${path}`
}

function buildHeaders(hasJsonBody) {
  const headers = {
    Accept: 'application/json',
  }

  if (hasJsonBody) {
    headers['Content-Type'] = 'application/json'
  }

  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return headers
}

async function readResponseBody(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

function firstValidationMessage(errors) {
  if (!errors || typeof errors !== 'object') return null

  for (const value of Object.values(errors)) {
    if (Array.isArray(value) && value.length > 0) return String(value[0])
    if (typeof value === 'string' && value) return value
  }

  return null
}

function resolveErrorMessage(status, payload) {
  const backendMessage = typeof payload?.message === 'string' ? payload.message : ''

  if (status === 422) {
    return firstValidationMessage(payload?.errors) || backendMessage || 'Data yang dikirim tidak valid.'
  }

  if (status === 401) {
    return backendMessage || 'Email atau password tidak sesuai.'
  }

  if (status === 403) {
    return backendMessage || 'Anda tidak memiliki akses ke tindakan ini.'
  }

  if (status === 429) {
    return 'Terlalu banyak percobaan. Silakan coba lagi beberapa saat lagi.'
  }

  if (status >= 500) {
    return backendMessage || 'Terjadi kesalahan pada server. Silakan coba lagi.'
  }

  return backendMessage || 'Permintaan tidak dapat diproses.'
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  const hasJsonBody = body !== undefined && !(typeof FormData !== 'undefined' && body instanceof FormData)
  let response

  try {
    response = await fetch(`${API_BASE_URL}${normalizePath(path)}`, {
      method,
      headers: buildHeaders(hasJsonBody),
      body: body === undefined ? undefined : hasJsonBody ? JSON.stringify(body) : body,
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi Anda.', 0)
  }

  const payload = await readResponseBody(response)

  if (!response.ok) {
    throw new ApiError(resolveErrorMessage(response.status, payload), response.status, payload)
  }

  return payload
}

export const api = {
  get: (path, options = {}) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options = {}) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: 'PATCH', body }),
}
