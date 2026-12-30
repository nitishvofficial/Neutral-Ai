import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import {
  ChevronsUpDown,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react'
import { NAV_ITEMS, NAV_SECTIONS } from '../../data/navigation'
import { cn } from '../common/cn'
import { Logo } from './Logo'

export interface SidebarUser {
  name: string
  role: string
  initials: string
}

export interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  user: SidebarUser
}

interface SidebarContentProps {
  collapsed: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  onCloseMobile?: () => void
  user: SidebarUser
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onNavigate,
  onCloseMobile,
  user,
}: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border px-4',
          collapsed ? 'justify-center px-2' : 'justify-between',
        )}
      >
        <NavLink
          to="/"
          onClick={onNavigate}
          aria-label="Neutral AI home"
          className="focus-ring rounded-lg"
        >
          <Logo collapsed={collapsed} />
        </NavLink>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink-primary lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="focus-ring hidden h-7 w-7 items-center justify-center rounded-[var(--radius-control)] text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink-primary lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expand toggle strip when collapsed on desktop */}
      {onToggleCollapse && collapsed && (
        <div className="hidden justify-center border-b border-border-subtle py-2.5 lg:flex">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="focus-ring inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-ink-muted transition-colors hover:bg-navy-50 hover:text-navy-800"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Primary navigation */}
      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4"
      >
        <div className="space-y-5">
          {NAV_SECTIONS.map((section, sectionIndex) => {
            const items = NAV_ITEMS.filter((item) => item.section === section.id)
            if (items.length === 0) return null

            return (
              <div key={section.id} className="space-y-1">
                {collapsed ? (
                  sectionIndex > 0 && (
                    <div
                      className="mx-auto my-2 h-px w-7 bg-border"
                      aria-hidden="true"
                    />
                  )
                ) : (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.08em] text-ink-subtle uppercase">
                    {section.label}
                  </p>
                )}

                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon

                    return (
                      <li key={item.id}>
                        <NavLink
                          to={item.path}
                          end={item.path === '/'}
                          onClick={onNavigate}
                          title={collapsed ? item.label : undefined}
                          aria-label={collapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            cn(
                              'focus-ring group relative flex items-center rounded-[var(--radius-control)] text-sm font-medium transition-colors duration-150',
                              collapsed
                                ? 'mx-auto h-10 w-10 justify-center'
                                : 'h-9.5 gap-3 px-2.5',
                              isActive
                                ? 'bg-navy-50 text-navy-900'
                                : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary',
                            )
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {/* Active left accent bar */}
                              {isActive && (
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'absolute left-0 rounded-r-full bg-accent-600 transition-all',
                                    collapsed
                                      ? 'top-2 bottom-2 w-[3px]'
                                      : 'top-1.5 bottom-1.5 w-[3px]',
                                  )}
                                />
                              )}
                              <Icon
                                className={cn(
                                  'h-[18px] w-[18px] shrink-0 transition-colors',
                                  isActive
                                    ? 'text-navy-800'
                                    : 'text-ink-subtle group-hover:text-ink-secondary',
                                )}
                                strokeWidth={isActive ? 2.1 : 1.85}
                                aria-hidden="true"
                              />
                              {!collapsed && (
                                <span className="truncate">{item.label}</span>
                              )}
                            </>
                          )}
                        </NavLink>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      </nav>

      {/* User profile footer */}
      <div className="shrink-0 border-t border-border p-3">
        <div
          title={collapsed ? `${user.name} · ${user.role}` : undefined}
          className={cn(
            'flex items-center rounded-[var(--radius-control)] transition-colors hover:bg-surface-subtle',
            collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2 py-2',
          )}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold tracking-wide text-white ring-2 ring-navy-100"
            aria-hidden="true"
          >
            {user.initials}
          </div>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-medium text-ink-primary">
                  {user.name}
                </p>
                <p className="truncate text-xs text-ink-muted">{user.role}</p>
              </div>
              <ChevronsUpDown
                className="h-4 w-4 shrink-0 text-ink-subtle"
                aria-hidden="true"
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
}: SidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen, onCloseMobile])

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-border bg-surface transition-[width] duration-200 ease-in-out lg:sticky lg:top-0 lg:block lg:h-screen',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          user={user}
        />
      </aside>

      {/* Mobile slide-over drawer */}
      <div
        className={cn(
          'fixed inset-0 z-40 lg:hidden',
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!mobileOpen}
      >
        {/* Backdrop */}
        <div
          onClick={onCloseMobile}
          className={cn(
            'fixed inset-0 bg-navy-950/40 backdrop-blur-[1px] transition-opacity duration-200',
            mobileOpen ? 'opacity-100' : 'opacity-0',
          )}
        />

        {/* Drawer panel */}
        <aside
          role="dialog"
          aria-modal={mobileOpen || undefined}
          aria-label="Mobile navigation"
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-surface shadow-[var(--shadow-modal)] transition-transform duration-200 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          <SidebarContent
            collapsed={false}
            onNavigate={onCloseMobile}
            onCloseMobile={onCloseMobile}
            user={user}
          />
        </aside>
      </div>
    </>
  )
}
