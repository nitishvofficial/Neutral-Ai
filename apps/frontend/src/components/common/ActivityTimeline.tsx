import { Check, Clock } from 'lucide-react'
import type { ActivityTimelineItem } from '../../types/dashboard'
import { cn } from './cn'

export interface ActivityTimelineProps {
  items: ReadonlyArray<ActivityTimelineItem>
  className?: string
}

export function ActivityTimeline({ items, className }: ActivityTimelineProps) {
  return (
    <ol className={cn('relative space-y-0', className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1
        const isCompleted = item.status === 'completed'
        const isCurrent = item.status === 'current'

        return (
          <li key={item.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {/* Vertical connector line */}
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute top-7 bottom-0 left-[13px] w-px',
                  isCompleted ? 'bg-success-200' : 'bg-border',
                )}
              />
            )}

            {/* Step marker */}
            <div className="relative z-10 mt-0.5 shrink-0">
              {isCompleted ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-success-200 bg-success-50 text-success-700">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                </span>
              ) : isCurrent ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-accent-500 bg-accent-50 text-accent-700 shadow-[0_0_0_3px_rgba(59,130,246,0.12)]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                </span>
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface-subtle">
                  <span className="h-2 w-2 rounded-full bg-ink-subtle" />
                </span>
              )}
            </div>

            {/* Step details */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <p
                  className={cn(
                    'text-xs font-semibold tracking-tight',
                    isCurrent ? 'text-accent-700' : 'text-ink-primary',
                  )}
                >
                  {item.stage}
                </p>
                <time className="text-[11px] text-ink-subtle whitespace-nowrap tabular-nums">
                  {item.timestamp}
                </time>
              </div>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {item.description}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-[11px] text-ink-muted">{item.actor}</span>
                {item.referenceId && (
                  <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-navy-800">
                    {item.referenceId}
                  </span>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
