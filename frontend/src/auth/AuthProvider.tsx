import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import axios from 'axios'
import {
  api,
  apiErrorMessage,
  clearAccessToken,
  hasAccessToken,
  saveAccessToken,
  type User,
} from '../api/client'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => hasAccessToken())
  const [sessionError, setSessionError] = useState<string | null>(null)

  useEffect(() => {
    if (!hasAccessToken()) return

    api
      .get<User>('/auth/me')
      .then(({ data }) => setUser(data))
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          clearAccessToken()
        }
        setSessionError(apiErrorMessage(error, 'Could not restore your session.'))
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setSessionError(null)
    const { data } = await api.post<{ access_token: string }>('/auth/login', {
      email,
      password,
    })
    saveAccessToken(data.access_token)
    try {
      const profile = await api.get<User>('/auth/me')
      setUser(profile.data)
    } catch (error) {
      clearAccessToken()
      throw error
    }
  }, [])

  const logout = useCallback(() => {
    clearAccessToken()
    setUser(null)
    setSessionError(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, sessionError, login, logout }),
    [user, loading, sessionError, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
