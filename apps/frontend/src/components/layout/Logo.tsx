import { cn } from '../common/cn'

export interface LogoProps {
  collapsed?: boolean
  className?: string
}

export function Logo({ collapsed = false, className }: LogoProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2.5 select-none',
        collapsed && 'justify-center',
        className,
      )}
    >
      {/* Geometric Neutral AI mark */}
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-900 shadow-[var(--shadow-xs)] ring-1 ring-inset ring-white/10"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5"
        >
          <path
            d="M5.5 18.5V5.5L18.5 18.5V5.5"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="5.5" r="2.2" fill="#60A5FA" />
        </svg>
      </div>

      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[15px] font-semibold tracking-tight text-navy-900">
            Neutral <span className="text-accent-600">AI</span>
          </p>
          <p className="truncate text-[10px] font-medium tracking-[0.08em] text-ink-muted uppercase">
            Enterprise Suite
          </p>
        </div>
      )}
    </div>
  )
}
