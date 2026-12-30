import type { HTMLAttributes } from 'react'
import type { StatusVariant } from '../../types/common'
import { cn } from './cn'

export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: StatusVariant
  size?: BadgeSize
  dot?: boolean
}

const variantClasses: Record<StatusVariant, string> = {
  neutral: 'bg-surface-muted text-ink-secondary border-border',
  navy: 'bg-navy-50 text-navy-800 border-navy-200',
  info: 'bg-info-50 text-info-800 border-info-200',
  success: 'bg-success-50 text-success-800 border-success-200',
  warning: 'bg-warning-50 text-warning-800 border-warning-200',
  danger: 'bg-danger-50 text-danger-800 border-danger-200',
}

const dotClasses: Record<StatusVariant, string> = {
  neutral: 'bg-ink-subtle',
  navy: 'bg-navy-700',
  info: 'bg-info-500',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-500',
}

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[11px] gap-1.5',
  md: 'px-2.5 py-1 text-xs gap-1.5',
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  dot = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...rest}
    >
      {dot && (
        <span
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dotClasses[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
