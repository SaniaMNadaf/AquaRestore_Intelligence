import { createContext } from 'react'
import type { User } from '../api/client'

export type AuthContextValue = {
  user: User | null
  loading: boolean
  sessionError: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
