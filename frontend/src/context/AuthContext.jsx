import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  getStoredToken,
  setStoredToken,
  loginUser,
  registerUser,
  fetchCurrentUser,
} from '../services/bookingApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => getStoredToken())
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    let active = true
    fetchCurrentUser()
      .then((res) => {
        if (active) setUser(res.user)
      })
      .catch(() => {
        if (active) {
          setStoredToken('')
          setToken('')
          setUser(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const login = useCallback(async (credentials) => {
    const res = await loginUser(credentials)
    setStoredToken(res.token)
    setToken(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (payload) => {
    const res = await registerUser(payload)
    setStoredToken(res.token)
    setToken(res.token)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    setStoredToken('')
    setToken('')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
