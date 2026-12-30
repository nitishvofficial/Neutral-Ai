import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import { cn } from './cn'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  compact?: boolean
  bordered?: boolean
  className?: string
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  compact = false,
  bordered = true,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex w-full flex-col items-center justify-center text-center',
        compact ? 'px-4 py-8 gap-3' : 'px-6 py-14 gap-4',
        bordered &&
          'rounded-[var(--radius-card)] border border-dashed border-border-strong bg-surface-subtle/60',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-center rounded-full border border-border bg-surface text-navy-700 shadow-[var(--shadow-xs)]',
          compact ? 'h-10 w-10' : 'h-12 w-12',
        )}
        aria-hidden="true"
      >
        {icon ?? <Inbox className={compact ? 'h-5 w-5' : 'h-6 w-6'} />}
      </div>
      <div className="max-w-md space-y-1">
        <h3
          className={cn(
            'font-semibold text-ink-primary',
            compact ? 'text-sm' : 'text-base',
          )}
        >
          {title}
        </h3>
        {description && (
          <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
