import React, { createContext, useContext, useEffect, useState } from 'react'
import { api, ApiError, AuthUser } from './api'

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  register: (data: Record<string,string>) => Promise<AuthUser>
  logout: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('medishop_auth')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    api<AuthUser>('/api/auth/me')
      .then(current => {
        const merged = { ...current, token: user.token }
        localStorage.setItem('medishop_auth', JSON.stringify(merged))
        setUser(merged)
      })
      .catch(error => {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          localStorage.removeItem('medishop_auth')
          setUser(null)
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const save = (next: AuthUser) => {
    localStorage.setItem('medishop_auth', JSON.stringify(next))
    setUser(next)
  }
  const login = async (email: string, password: string) => {
    const next = await api<AuthUser>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    save(next)
    return next
  }
  const register = async (data: Record<string,string>) => {
    const next = await api<AuthUser>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    save(next)
    return next
  }
  const logout = () => {
    localStorage.removeItem('medishop_auth')
    setUser(null)
  }
  const refresh = async () => {
    if (!user) return
    const current = await api<AuthUser>('/api/auth/me')
    save({ ...current, token: user.token })
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
    {children}
  </AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
