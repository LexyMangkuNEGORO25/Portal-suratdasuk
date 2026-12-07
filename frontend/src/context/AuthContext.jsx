import { createContext, useCallback, useMemo, useState } from 'react'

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

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession)

  const login = useCallback((account) => {
    const safeUser = {
      id: account.id,
      name: account.name,
      username: account.username,
      role: account.role,
      clusterId: account.clusterId || null,
      jabatan: account.jabatan || '',
      email: account.email || '',
    }
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser))
    } catch {
      // Sesi tetap aktif di memori jika penyimpanan browser tidak tersedia.
    }
    setUser(safeUser)
    return safeUser
  }, [])

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(SESSION_KEY)
    } catch {
      // Abaikan kegagalan penyimpanan lokal.
    }
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      logout,
    }),
    [user, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
