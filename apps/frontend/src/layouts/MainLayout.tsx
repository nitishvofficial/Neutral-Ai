import { useCallback, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header, Sidebar, type SidebarUser } from '../components/layout'
import { useAuth, useDisclosure } from '../hooks'

const SIDEBAR_STORAGE_KEY = 'neutral-ai.sidebar-collapsed'

function getInitialCollapsedState(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'NA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function MainLayout() {
  const { user, backendOnline } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    getInitialCollapsedState,
  )
  const mobileMenu = useDisclosure(false)

  const sidebarUser: SidebarUser = useMemo(() => {
    if (user) {
      return {
        name: user.full_name || user.email,
        role: user.role.toUpperCase(),
        initials: getInitials(user.full_name || user.email),
      }
    }
    return {
      name: backendOnline ? 'Unauthenticated' : 'Backend Offline',
      role: backendOnline ? 'Sign in required' : 'Disconnected',
      initials: '--',
    }
  }, [user, backendOnline])

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors in restricted browsing contexts.
      }
      return next
    })
  }, [])

  return (
    <div className="flex min-h-screen w-full bg-canvas text-ink-primary">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenu.isOpen}
        onCloseMobile={mobileMenu.close}
        user={sidebarUser}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={mobileMenu.open}
          user={sidebarUser}
        />

        <main className="flex-1">
          <div className="app-container py-6 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
