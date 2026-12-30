import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Loader2 } from 'lucide-react'
import type { ControlSize } from '../../types/common'
import { cn } from './cn'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ControlSize
  isLoading?: boolean
  loadingText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  ref?: Ref<HTMLButtonElement>
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-navy-800 text-white border border-navy-800 shadow-[var(--shadow-xs)] hover:bg-navy-900 hover:border-navy-900 active:bg-navy-950',
  secondary:
    'bg-surface text-ink-primary border border-border shadow-[var(--shadow-xs)] hover:bg-surface-subtle hover:border-border-strong active:bg-surface-muted',
  outline:
    'bg-transparent text-navy-800 border border-navy-200 hover:bg-navy-50 hover:border-navy-300 active:bg-navy-100',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-muted hover:text-ink-primary active:bg-border',
  danger:
    'bg-danger-600 text-white border border-danger-600 shadow-[var(--shadow-xs)] hover:bg-danger-700 hover:border-danger-700 active:bg-danger-800',
}

const sizeClasses: Record<ControlSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-[var(--radius-control)]',
  md: 'h-9 px-4 text-sm gap-2 rounded-[var(--radius-control)]',
  lg: 'h-11 px-5 text-sm gap-2 rounded-[var(--radius-control)]',
}

const iconSizeClasses: Record<ControlSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-4 w-4',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className,
  children,
  type = 'button',
  ref,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'focus-ring inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors duration-150 select-none',
        'disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {isLoading ? (
        <Loader2
          className={cn(iconSizeClasses[size], 'animate-spin shrink-0')}
          aria-hidden="true"
        />
      ) : (
        leftIcon && (
          <span className="inline-flex shrink-0 items-center" aria-hidden="true">
            {leftIcon}
          </span>
        )
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
      {!isLoading && rightIcon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {rightIcon}
        </span>
      )}
    </button>
  )
}
