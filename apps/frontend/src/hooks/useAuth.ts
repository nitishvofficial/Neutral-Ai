import { createContext, useContext } from 'react'
import type { CurrentUser, UserRole } from '../types/api'

export interface DevRolePreset {
  role: UserRole
  label: string
  token: string
  description: string
}

export const DEV_ROLE_PRESETS: ReadonlyArray<DevRolePreset> = [
  {
    role: 'employee',
    label: 'Employee',
    token: 'dev-employee-token',
    description: 'Alice Employee · Creates requests',
  },
  {
    role: 'finance',
    label: 'Finance',
    token: 'dev-finance-token',
    description: 'Bob Finance · Finance approval & audit',
  },
  {
    role: 'management',
    label: 'Management',
    token: 'dev-management-token',
    description: 'Carol Management · Management approval & audit',
  },
  {
    role: 'admin',
    label: 'Admin',
    token: 'dev-admin-token',
    description: 'Dave Admin · All roles',
  },
]

export interface AuthContextValue {
  token: string
  user: CurrentUser | null
  backendOnline: boolean
  isLoadingSession: boolean
  authError: string | null
  setToken: (nextToken: string) => void
  switchDevRole: (role: UserRole) => void
  refreshSession: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
