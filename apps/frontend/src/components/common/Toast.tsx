import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { cn } from './cn'

export type ToastVariant = 'success' | 'info' | 'warning' | 'danger'

export interface ToastProps {
  title: string
  description?: string
  variant?: ToastVariant
  action?: ReactNode
  onDismiss: () => void
  className?: string
}

const variantStyles: Record<
  ToastVariant,
  { container: string; iconWrap: string; icon: ReactNode }
> = {
  success: {
    container: 'border-success-200 bg-success-50 text-success-800',
    iconWrap: 'text-success-700',
    icon: <CheckCircle2 className="h-5 w-5" aria-hidden="true" />,
  },
  info: {
    container: 'border-info-200 bg-info-50 text-info-800',
    iconWrap: 'text-info-700',
    icon: <Info className="h-5 w-5" aria-hidden="true" />,
  },
  warning: {
    container: 'border-warning-200 bg-warning-50 text-warning-800',
    iconWrap: 'text-warning-700',
    icon: <AlertCircle className="h-5 w-5" aria-hidden="true" />,
  },
  danger: {
    container: 'border-danger-200 bg-danger-50 text-danger-800',
    iconWrap: 'text-danger-700',
    icon: <AlertCircle className="h-5 w-5" aria-hidden="true" />,
  },
}

export function Toast({
  title,
  description,
  variant = 'success',
  action,
  onDismiss,
  className,
}: ToastProps) {
  const styles = variantStyles[variant]

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col gap-3 rounded-[var(--radius-card)] border px-4 py-3.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between',
        styles.container,
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn('mt-0.5 shrink-0', styles.iconWrap)}>
          {styles.icon}
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold">{title}</p>
          {description && (
            <p className="text-xs opacity-90 leading-relaxed">{description}</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
        {action}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] opacity-70 transition-opacity hover:bg-black/5 hover:opacity-100"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
