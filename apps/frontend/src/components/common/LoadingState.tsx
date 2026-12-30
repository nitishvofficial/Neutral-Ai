import { Loader2 } from 'lucide-react'
import { cn } from './cn'

export type LoadingStateVariant = 'spinner' | 'inline' | 'skeleton'

export interface LoadingStateProps {
  variant?: LoadingStateVariant
  title?: string
  description?: string
  rows?: number
  fullHeight?: boolean
  className?: string
}

export function LoadingState({
  variant = 'spinner',
  title = 'Loading...',
  description,
  rows = 4,
  fullHeight = false,
  className,
}: LoadingStateProps) {
  if (variant === 'inline') {
    return (
      <span
        role="status"
        aria-live="polite"
        className={cn(
          'inline-flex items-center gap-2 text-sm text-ink-muted',
          className,
        )}
      >
        <Loader2
          className="h-4 w-4 animate-spin text-navy-700"
          aria-hidden="true"
        />
        <span>{title}</span>
      </span>
    )
  }

  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={title}
        className={cn('space-y-3', className)}
      >
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-4 rounded-[var(--radius-control)] border border-border-subtle bg-surface p-4"
          >
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-surface-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/5 animate-pulse rounded bg-surface-muted" />
              <div className="h-3 w-3/5 animate-pulse rounded bg-border-subtle" />
            </div>
            <div className="hidden h-6 w-20 animate-pulse rounded-full bg-surface-muted sm:block" />
          </div>
        ))}
        <span className="sr-only">{title}</span>
      </div>
    )
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex w-full flex-col items-center justify-center gap-3 px-6 py-12 text-center',
        fullHeight && 'min-h-[60vh]',
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-navy-100 bg-navy-50 text-navy-700">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-ink-primary">{title}</p>
        {description && (
          <p className="max-w-sm text-xs text-ink-muted">{description}</p>
        )}
      </div>
    </div>
  )
}
