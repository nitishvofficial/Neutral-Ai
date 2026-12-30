import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header, Sidebar, type SidebarUser } from '../components/layout'
import { useDisclosure } from '../hooks'

const SIDEBAR_STORAGE_KEY = 'neutral-ai.sidebar-collapsed'

const PLACEHOLDER_USER: SidebarUser = {
  name: 'Alex Morgan',
  role: 'Procurement Lead',
  initials: 'AM',
}

function getInitialCollapsedState(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    getInitialCollapsedState,
  )
  const mobileMenu = useDisclosure(false)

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
        user={PLACEHOLDER_USER}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={mobileMenu.open}
          user={PLACEHOLDER_USER}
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
