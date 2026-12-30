import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  getStoredAuthToken,
  procurementApi,
  setStoredAuthToken,
} from '../services'
import type { ApiErrorShape } from '../types/common'
import type { CurrentUser, UserRole } from '../types/api'
import { AuthContext, DEV_ROLE_PRESETS } from './useAuth'

export interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setTokenState] = useState<string>(getStoredAuthToken)
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [backendOnline, setBackendOnline] = useState<boolean>(false)
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const refreshSession = useCallback(async () => {
    setIsLoadingSession(true)
    setAuthError(null)

    try {
      await procurementApi.healthCheck()
      setBackendOnline(true)
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setBackendOnline(false)
      setUser(null)
      setAuthError(
        apiErr.message ||
          'Backend API is unreachable. Start FastAPI on port 8000.',
      )
      setIsLoadingSession(false)
      return
    }

    try {
      const me = await procurementApi.getMe()
      setUser(me)
      setAuthError(null)
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setUser(null)
      setAuthError(
        apiErr.message ||
          'Authentication failed. Ensure ALLOW_DEV_AUTH_BYPASS=true or provide a valid JWT.',
      )
    } finally {
      setIsLoadingSession(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void refreshSession()
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, refreshSession])

  const setToken = useCallback((nextToken: string) => {
    const trimmed = nextToken.trim()
    setStoredAuthToken(trimmed)
    setTokenState(trimmed)
  }, [])

  const switchDevRole = useCallback(
    (role: UserRole) => {
      const preset = DEV_ROLE_PRESETS.find((item) => item.role === role)
      if (preset) {
        setToken(preset.token)
      }
    },
    [setToken],
  )

  const value = useMemo(
    () => ({
      token,
      user,
      backendOnline,
      isLoadingSession,
      authError,
      setToken,
      switchDevRole,
      refreshSession,
    }),
    [
      token,
      user,
      backendOnline,
      isLoadingSession,
      authError,
      setToken,
      switchDevRole,
      refreshSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
