import { useId, type Ref, type TextareaHTMLAttributes } from 'react'
import { cn } from './cn'

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  helperText?: string
  error?: string
  containerClassName?: string
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({
  label,
  helperText,
  error,
  required,
  disabled,
  rows = 3,
  id,
  className,
  containerClassName,
  ref,
  ...rest
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const messageId = `${textareaId}-message`
  const hasMessage = Boolean(error || helperText)

  return (
    <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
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
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        className={cn(
          'w-full resize-y rounded-[var(--radius-control)] border bg-surface px-3 py-2 text-sm text-ink-primary placeholder:text-ink-subtle transition-colors duration-150',
          'focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/15',
          'hover:border-border-strong',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted disabled:hover:border-border',
          error
            ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15'
            : 'border-border',
          className,
        )}
        {...rest}
      />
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
