import { useId, type Ref, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import type { ControlSize, SelectOption } from '../../types/common'
import { cn } from './cn'

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label?: string
  helperText?: string
  error?: string
  placeholder?: string
  options?: ReadonlyArray<SelectOption>
  selectSize?: ControlSize
  containerClassName?: string
  ref?: Ref<HTMLSelectElement>
}

const sizeClasses: Record<ControlSize, string> = {
  sm: 'h-8 text-xs',
  md: 'h-9.5 text-sm',
  lg: 'h-11 text-sm',
}

export function Select({
  label,
  helperText,
  error,
  placeholder,
  options,
  selectSize = 'md',
  required,
  disabled,
  id,
  className,
  containerClassName,
  children,
  ref,
  ...rest
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const messageId = `${selectId}-message`
  const hasMessage = Boolean(error || helperText)

  return (
    <div className={cn('flex w-full flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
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
        <select
          ref={ref}
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'w-full appearance-none rounded-[var(--radius-control)] border bg-surface pl-3 pr-9 text-ink-primary transition-colors duration-150',
            'focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/15',
            'hover:border-border-strong',
            'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted disabled:hover:border-border',
            error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-500/15'
              : 'border-border',
            sizeClasses[selectSize],
            className,
          )}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled={required}>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  {option.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2.5 h-4 w-4 text-ink-subtle"
          aria-hidden="true"
        />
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
