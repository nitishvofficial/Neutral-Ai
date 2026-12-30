import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import type { ControlSize } from '../../types/common'
import { cn } from './cn'

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string
  helperText?: string
  error?: string
  inputSize?: ControlSize
  leftIcon?: ReactNode
  rightElement?: ReactNode
  containerClassName?: string
  ref?: Ref<HTMLInputElement>
}

const sizeClasses: Record<ControlSize, string> = {
  sm: 'h-8 text-xs',
  md: 'h-9.5 text-sm',
  lg: 'h-11 text-sm',
}

export function Input({
  label,
  helperText,
  error,
  inputSize = 'md',
  leftIcon,
  rightElement,
  required,
  disabled,
  id,
  className,
  containerClassName,
  ref,
  ...rest
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const messageId = `${inputId}-message`
  const hasMessage = Boolean(error || helperText)

  return (
    <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-ink-primary select-none"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className="pointer-events-none absolute left-3 inline-flex items-center text-ink-subtle"
            aria-hidden="true"
          >
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'w-full rounded-[var(--radius-control)] border bg-surface px-3 text-ink-primary placeholder:text-ink-subtle transition-colors duration-150',
            'focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/15',
            'hover:border-border-strong',
            'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted disabled:hover:border-border',
            error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15'
              : 'border-border',
            leftIcon ? 'pl-9' : '',
            rightElement ? 'pr-9' : '',
            sizeClasses[inputSize],
            className,
          )}
          {...rest}
        />
        {rightElement && (
          <span className="absolute right-3 inline-flex items-center text-ink-muted">
            {rightElement}
          </span>
        )}
      </div>
      {hasMessage && (
        <p
          id={messageId}
          className={cn(
            'text-xs leading-normal',
            error ? 'text-danger-700' : 'text-ink-muted',
          )}
        >
          {error ?? helperText}
        </p>
      )}
    </div>
  )
}
