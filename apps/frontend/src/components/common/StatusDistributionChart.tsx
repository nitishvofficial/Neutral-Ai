import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import type { StatusDistributionDatum } from '../../types/dashboard'
import { cn } from './cn'

export interface StatusDistributionChartProps {
  data: ReadonlyArray<StatusDistributionDatum>
  centerLabel?: string
  className?: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    name?: string
    value?: number
    payload?: StatusDistributionDatum
  }>
  total: number
}

function StatusTooltip({ active, payload, total }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const entry = payload[0]
  const value = entry.value ?? 0
  const percent = total > 0 ? Math.round((value / total) * 100) : 0

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-elevated)]">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: entry.payload?.color }}
        />
        <span className="font-medium text-ink-primary">{entry.name}</span>
      </div>
      <p className="mt-1 tabular-nums text-ink-muted">
        <span className="font-semibold text-ink-primary">{value}</span> requests ({percent}%)
      </p>
    </div>
  )
}

export function StatusDistributionChart({
  data,
  centerLabel = 'Total',
  className,
}: StatusDistributionChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const chartData = data.map((item) => ({ ...item }))

  return (
    <div className={cn('flex flex-col gap-5 sm:flex-row sm:items-center', className)}>
      {/* Donut chart */}
      <div className="relative mx-auto h-52 w-52 shrink-0 sm:mx-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<StatusTooltip total={total} />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Centered summary */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="tabular-nums text-2xl font-semibold tracking-tight text-ink-primary">
            {total}
          </span>
          <span className="text-[11px] font-medium text-ink-muted">
            {centerLabel}
          </span>
        </div>
      </div>

      {/* Legend list */}
      <ul className="min-w-0 flex-1 space-y-2.5">
        {data.map((item) => {
          const percent = total > 0 ? Math.round((item.value / total) * 100) : 0
          return (
            <li
              key={item.name}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-ink-secondary">
                  {item.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="font-semibold text-ink-primary">
                  {item.value}
                </span>
                <span className="w-8 text-right text-ink-subtle">
                  {percent}%
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
