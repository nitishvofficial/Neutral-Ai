import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { cn } from './cn'

export interface BreadcrumbItem {
  label: string
  to?: string
}

export interface PageHeaderProps {
  title: string
  description?: string
  eyebrow?: string
  badge?: ReactNode
  breadcrumbs?: ReadonlyArray<BreadcrumbItem>
  actions?: ReactNode
  divider?: boolean
  className?: string
}

export function PageHeader({
  title,
  description,
  eyebrow,
  badge,
  breadcrumbs,
  actions,
  divider = true,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3',
        divider && 'border-b border-border pb-5',
        className,
      )}
    >
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            {breadcrumbs.map((item, index) => {
              const isLast = index === breadcrumbs.length - 1
              return (
                <li
                  key={`${item.label}-${index}`}
                  className="inline-flex items-center gap-1.5"
                >
                  {item.to && !isLast ? (
                    <Link
                      to={item.to}
                      className="rounded transition-colors hover:text-navy-800 focus-ring"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      className={cn(isLast && 'font-medium text-ink-primary')}
                      aria-current={isLast ? 'page' : undefined}
                    >
                      {item.label}
                    </span>
                  )}
                  {!isLast && (
                    <ChevronRight
                      className="h-3.5 w-3.5 text-ink-subtle"
                      aria-hidden="true"
                    />
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow && <p className="eyebrow-label">{eyebrow}</p>}
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="max-w-2xl text-sm text-ink-muted leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </header>
  )
}
