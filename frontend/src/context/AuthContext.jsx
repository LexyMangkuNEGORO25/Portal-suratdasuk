import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { ApiError, api, clearToken, getToken, setToken } from '../lib/api'

export const AuthContext = createContext(null)

const SESSION_KEY = 'psp_portal_session_v1'

function readSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.id || !parsed?.role) return null
    return parsed
  } catch {
    return null
  }
}

function persistSession(user) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(user))
  } catch {
    // Sesi tetap aktif di memori jika penyimpanan browser tidak tersedia.
  }
}

function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    // Abaikan kegagalan penyimpanan lokal.
  }
}

function mapUser(rawUser) {
  if (!rawUser?.id || !rawUser?.role?.name) return null

  return {
    id: rawUser.id,
    name: rawUser.name,
    email: rawUser.email || '',
    role: rawUser.role.name,
    clusterId: rawUser.cluster?.code || null,
    jabatan: rawUser.jabatan || '',
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function restoreSession() {
      if (!getToken()) {
        clearSession()
        if (!cancelled) {
          setUser(null)
          setIsLoading(false)
        }
        return
      }

      try {
        const response = await api.get('/me')
        const sessionUser = mapUser(response?.data?.user)

        if (!sessionUser) {
          throw new ApiError('Sesi tidak valid.', 401)
        }

        persistSession(sessionUser)
        if (!cancelled) setUser(sessionUser)
      } catch {
        clearToken()
        clearSession()
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const response = await api.post('/login', { email, password })
    const token = response?.data?.token
    const sessionUser = mapUser(response?.data?.user)

    if (!token || !sessionUser) {
      throw new ApiError('Respons login dari server tidak valid.', 500)
    }

    setToken(token)
    persistSession(sessionUser)
    setUser(sessionUser)
    return sessionUser
  }, [])

  const logout = useCallback(async () => {
    try {
      if (getToken()) {
        await api.post('/logout')
      }
    } catch {
      // Sesi lokal tetap dibersihkan meskipun permintaan logout gagal.
    } finally {
      clearToken()
      clearSession()
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      logout,
    }),
    [user, isLoading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
