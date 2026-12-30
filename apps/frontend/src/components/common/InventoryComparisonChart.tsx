import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { InventoryItem } from '../../types/inventory'
import { cn } from './cn'

export interface InventoryComparisonChartProps {
  items: ReadonlyArray<InventoryItem>
  className?: string
}

interface ComparisonDatum {
  name: string
  fullName: string
  available: number
  requested: number
  shortage: number
  unit: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    payload?: ComparisonDatum
  }>
}

function ComparisonTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null
  }
  const item = payload[0].payload

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2.5 text-xs shadow-[var(--shadow-elevated)]">
      <p className="mb-1.5 font-semibold text-ink-primary">{item.fullName}</p>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-success-500" />
            Available
          </span>
          <span className="font-semibold text-ink-primary">
            {item.available} {item.unit}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-navy-800" />
            Requested
          </span>
          <span className="font-semibold text-ink-primary">
            {item.requested} {item.unit}
          </span>
        </div>
        {item.shortage > 0 && (
          <div className="mt-1 flex items-center justify-between gap-5 border-t border-border-subtle pt-1 text-danger-700">
            <span className="font-medium">Shortage</span>
            <span className="font-bold">
              {item.shortage} {item.unit}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function shortenLabel(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim()
  if (cleaned.length <= 16) return cleaned
  return `${cleaned.slice(0, 14).trim()}…`
}

export function InventoryComparisonChart({
  items,
  className,
}: InventoryComparisonChartProps) {
  const chartData: ComparisonDatum[] = items.map((item) => ({
    name: shortenLabel(item.materialName),
    fullName: item.materialName,
    available: item.availableQty,
    requested: item.requestedQty,
    shortage: item.shortageQty,
    unit: item.unit,
  }))

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs">
        <div className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-success-500"
            aria-hidden="true"
          />
          <span className="font-medium text-ink-secondary">
            Available Stock
          </span>
        </div>
        <div className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm bg-navy-800"
            aria-hidden="true"
          />
          <span className="font-medium text-ink-secondary">
            Requested Stock
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 6, right: 8, left: -16, bottom: 8 }}
            barGap={4}
            barCategoryGap="26%"
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              dy={8}
              interval={0}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9', opacity: 0.75 }}
              content={<ComparisonTooltip />}
            />
            <Bar
              dataKey="available"
              name="Available Stock"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
              maxBarSize={26}
            />
            <Bar
              dataKey="requested"
              name="Requested Stock"
              fill="#16315b"
              radius={[4, 4, 0, 0]}
              maxBarSize={26}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
