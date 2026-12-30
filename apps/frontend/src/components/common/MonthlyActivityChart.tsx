import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { MonthlyActivityDatum } from '../../types/dashboard'
import { cn } from './cn'

export interface MonthlyActivityChartProps {
  data: ReadonlyArray<MonthlyActivityDatum>
  className?: string
}

interface CustomTooltipProps {
  active?: boolean
  label?: string
  payload?: Array<{
    name?: string
    value?: number
    color?: string
  }>
}

function ActivityTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2.5 text-xs shadow-[var(--shadow-elevated)]">
      <p className="mb-1.5 font-semibold text-ink-primary">{label} 2026</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-1.5 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </div>
            <span className="font-semibold tabular-nums text-ink-primary">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const SERIES = [
  { key: 'submitted', label: 'Submitted', color: '#16315b' },
  { key: 'approved', label: 'Approved', color: '#3b82f6' },
  { key: 'completed', label: 'Completed', color: '#10b981' },
] as const

export function MonthlyActivityChart({
  data,
  className,
}: MonthlyActivityChartProps) {
  const chartData = data.map((item) => ({ ...item }))

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Clean inline legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {SERIES.map((series) => (
          <div key={series.key} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: series.color }}
              aria-hidden="true"
            />
            <span className="font-medium text-ink-secondary">
              {series.label}
            </span>
          </div>
        ))}
      </div>

      {/* Responsive bar chart */}
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
            barGap={4}
            barCategoryGap="24%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 12 }}
              dy={6}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
              content={<ActivityTooltip />}
            />
            {SERIES.map((series) => (
              <Bar
                key={series.key}
                dataKey={series.key}
                name={series.label}
                fill={series.color}
                radius={[4, 4, 0, 0]}
                maxBarSize={20}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
