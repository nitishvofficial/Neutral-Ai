import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { StatusVariant } from '../../types/common'
import type { KpiTrendDirection } from '../../types/dashboard'
import { Card } from './Card'
import { cn } from './cn'

export interface StatCardProps {
  title: string
  value: string | number
  icon: ReactNode
  variant?: StatusVariant
  changeLabel?: string
  trend?: KpiTrendDirection
  /** When false, a downward trend is highlighted positively (e.g. fewer pending items). */
  positiveIsGood?: boolean
  caption?: string
  className?: string
}

const iconToneClasses: Record<StatusVariant, string> = {
  neutral: 'bg-surface-muted text-ink-secondary border-border',
  navy: 'bg-navy-50 text-navy-800 border-navy-100',
  info: 'bg-info-50 text-info-700 border-info-200',
  success: 'bg-success-50 text-success-700 border-success-200',
  warning: 'bg-warning-50 text-warning-700 border-warning-200',
  danger: 'bg-danger-50 text-danger-700 border-danger-200',
}

export function StatCard({
  title,
  value,
  icon,
  variant = 'navy',
  changeLabel,
  trend = 'neutral',
  positiveIsGood = true,
  caption,
  className,
}: StatCardProps) {
  const isPositiveTrend =
    trend === 'neutral'
      ? null
      : (trend === 'up' && positiveIsGood) ||
        (trend === 'down' && !positiveIsGood)

  const trendClasses =
    isPositiveTrend === null
      ? 'bg-warning-50 text-warning-800 border-warning-200'
      : isPositiveTrend
        ? 'bg-success-50 text-success-800 border-success-200'
        : 'bg-danger-50 text-danger-800 border-danger-200'

  const TrendIcon =
    trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus

  return (
    <Card
      padding="md"
      interactive
      className={cn('flex flex-col justify-between gap-4', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-xs font-medium text-ink-muted">{title}</p>
          <p className="tabular-nums text-3xl font-semibold tracking-tight text-ink-primary">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border',
            iconToneClasses[variant],
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      {(changeLabel || caption) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
          {changeLabel && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none tabular-nums',
                trendClasses,
              )}
            >
              <TrendIcon className="h-3 w-3" aria-hidden="true" />
              {changeLabel}
            </span>
          )}
          {caption && (
            <span className="truncate text-xs text-ink-muted">{caption}</span>
          )}
        </div>
      )}
    </Card>
  )
}
