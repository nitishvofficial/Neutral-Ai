import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cn } from './cn'

export type CardPadding = 'none' | 'sm' | 'md' | 'lg'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding
  interactive?: boolean
  elevated?: boolean
  ref?: Ref<HTMLDivElement>
}

const paddingClasses: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export function Card({
  padding = 'md',
  interactive = false,
  elevated = false,
  className,
  children,
  ref,
  ...rest
}: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-surface border border-border rounded-[var(--radius-card)]',
        elevated
          ? 'shadow-[var(--shadow-elevated)]'
          : 'shadow-[var(--shadow-card)]',
        interactive &&
          'transition-all duration-150 hover:border-border-strong hover:shadow-[var(--shadow-elevated)]',
        paddingClasses[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  actions?: ReactNode
  border?: boolean
}

export function CardHeader({
  actions,
  border = false,
  className,
  children,
  ...rest
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between',
        border && 'border-b border-border-subtle pb-4 mb-5',
        className,
      )}
      {...rest}
    >
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}

export function CardTitle({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-base font-semibold tracking-tight text-ink-primary',
        className,
      )}
      {...rest}
    >
      {children}
    </h3>
  )
}

export function CardDescription({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm text-ink-muted leading-relaxed', className)}
      {...rest}
    >
      {children}
    </p>
  )
}

export function CardContent({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('text-sm text-ink-secondary', className)} {...rest}>
      {children}
    </div>
  )
}

export function CardFooter({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}
