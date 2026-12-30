import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, ChevronRight, Menu, Shield } from 'lucide-react'
import { getNavItemByPath } from '../../data/navigation'
import { DEV_ROLE_PRESETS, useAuth } from '../../hooks'
import type { UserRole } from '../../types/api'
import { Badge } from '../common/Badge'
import { cn } from '../common/cn'
import type { SidebarUser } from './Sidebar'

export interface HeaderProps {
  onOpenMobileMenu: () => void
  user: SidebarUser
}

export function Header({ onOpenMobileMenu, user }: HeaderProps) {
  const { pathname } = useLocation()
  const { user: authUser, backendOnline, switchDevRole } = useAuth()
  const activeItem = getNavItemByPath(pathname)
  const isHome = activeItem.path === '/'

  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!notificationsOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node)
      ) {
        setNotificationsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [notificationsOpen])

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      {/* Left: mobile menu trigger + breadcrumbs */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm">
            <li className="hidden shrink-0 sm:inline-flex">
              <Link
                to="/"
                className="focus-ring rounded text-ink-muted transition-colors hover:text-navy-800"
              >
                Neutral AI
              </Link>
            </li>

            {!isHome && (
              <>
                <li
                  className="hidden shrink-0 text-ink-subtle sm:inline-flex"
                  aria-hidden="true"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </li>
                <li className="hidden shrink-0 text-ink-muted md:inline-flex">
                  {activeItem.eyebrow}
                </li>
              </>
            )}

            <li
              className="hidden shrink-0 text-ink-subtle sm:inline-flex"
              aria-hidden="true"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li
              className="truncate font-medium text-ink-primary"
              aria-current="page"
            >
              {activeItem.label}
            </li>
          </ol>
        </nav>
      </div>

      {/* Right: role switcher + backend status + notifications + user chip */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-1.5 md:flex">
          <Badge variant={backendOnline ? 'success' : 'danger'} size="sm" dot>
            {backendOnline ? 'API Connected' : 'API Offline'}
          </Badge>
          <div className="flex items-center gap-1 rounded-[var(--radius-control)] border border-border bg-surface-subtle px-2 py-1">
            <Shield className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
            <select
              aria-label="Switch active dev role"
              value={(authUser?.role as UserRole) ?? 'employee'}
              onChange={(event) =>
                switchDevRole(event.target.value as UserRole)
              }
              className="bg-transparent text-xs font-medium text-ink-primary focus:outline-none"
            >
              {DEV_ROLE_PRESETS.map((preset) => (
                <option key={preset.role} value={preset.role}>
                  Role: {preset.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notifications dropdown */}
        <div ref={popoverRef} className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            aria-haspopup="menu"
            className={cn(
              'focus-ring relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-transparent text-ink-secondary transition-colors',
              notificationsOpen
                ? 'bg-navy-50 text-navy-900 border-navy-100'
                : 'hover:bg-surface-muted hover:text-ink-primary',
            )}
          >
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          {notificationsOpen && (
            <div
              role="menu"
              aria-label="Notifications panel"
              className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface shadow-[var(--shadow-elevated)]"
            >
              <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
                <p className="text-sm font-semibold text-ink-primary">
                  Notifications
                </p>
                <Badge variant="info" size="sm">
                  0 new
                </Badge>
              </div>
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-ink-primary">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Workflow alerts and procurement updates will appear here.
                </p>
              </div>
            </div>
          )}
        </div>

        <span
          className="hidden h-6 w-px bg-border sm:inline-block"
          aria-hidden="true"
        />

        {/* Compact user identity */}
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs font-semibold text-navy-800"
            aria-hidden="true"
          >
            {user.initials}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-medium text-ink-primary">{user.name}</p>
            <p className="text-[11px] text-ink-muted">{user.role}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
