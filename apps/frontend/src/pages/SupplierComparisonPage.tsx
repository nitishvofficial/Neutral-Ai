import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  GitPullRequest,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  Toast,
} from '../components/common'
import { cn } from '../components/common/cn'
import {
  DEMO_AI_RECOMMENDATION,
  formatInr,
  SOURCING_SCENARIO,
  SUPPLIER_QUOTES,
} from '../data'
import { useSupplierSelection } from '../hooks'
import type { SupplierQuote } from '../types'

interface PriceTooltipProps {
  active?: boolean
  payload?: Array<{
    payload?: {
      code: string
      name: string
      totalPrice: number
      savingsVsMax: number
    }
  }>
}

function PriceTooltip({ active, payload }: PriceTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null
  const entry = payload[0].payload

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-elevated)]">
      <p className="font-semibold text-ink-primary">
        {entry.code} · {entry.name}
      </p>
      <p className="mt-1 tabular-nums text-ink-secondary">
        Total: <span className="font-semibold text-ink-primary">{formatInr(entry.totalPrice)}</span>
      </p>
      {entry.savingsVsMax > 0 && (
        <p className="mt-0.5 tabular-nums font-medium text-success-700">
          Saves {formatInr(entry.savingsVsMax)} vs. highest
        </p>
      )}
    </div>
  )
}

interface DeliveryTooltipProps {
  active?: boolean
  payload?: Array<{
    payload?: {
      code: string
      name: string
      deliveryDays: number
      onTimeRate: number
    }
  }>
}

function DeliveryTooltip({ active, payload }: DeliveryTooltipProps) {
  if (!active || !payload || !payload[0]?.payload) return null
  const entry = payload[0].payload

  return (
    <div className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-elevated)]">
      <p className="font-semibold text-ink-primary">
        {entry.code} · {entry.name}
      </p>
      <p className="mt-1 tabular-nums text-ink-secondary">
        Lead time:{' '}
        <span className="font-semibold text-ink-primary">
          {entry.deliveryDays} days
        </span>
      </p>
      <p className="mt-0.5 tabular-nums text-ink-muted">
        On-time rate: {entry.onTimeRate}%
      </p>
    </div>
  )
}

export function SupplierComparisonPage() {
  const navigate = useNavigate()
  const { selection, selectSupplier } = useSupplierSelection()
  const [confirmationQuote, setConfirmationQuote] =
    useState<SupplierQuote | null>(null)

  const maxTotal = Math.max(...SUPPLIER_QUOTES.map((q) => q.totalPrice))
  const recommendedSupplier =
    SUPPLIER_QUOTES.find(
      (q) => q.id === DEMO_AI_RECOMMENDATION.recommendedSupplierId,
    ) ?? SUPPLIER_QUOTES[1]

  const priceChartData = SUPPLIER_QUOTES.map((quote) => ({
    code: quote.code,
    name: quote.name,
    totalPrice: quote.totalPrice,
    totalLakhs: Number((quote.totalPrice / 100_000).toFixed(2)),
    savingsVsMax: maxTotal - quote.totalPrice,
    isLowestPrice: Boolean(quote.isLowestPrice),
  }))

  const deliveryChartData = SUPPLIER_QUOTES.map((quote) => ({
    code: quote.code,
    name: quote.name,
    deliveryDays: quote.deliveryDays,
    onTimeRate: quote.onTimeRate,
    isFastestDelivery: Boolean(quote.isFastestDelivery),
  }))

  const handleSelectSupplier = (supplier: SupplierQuote) => {
    selectSupplier(supplier)
    setConfirmationQuote(supplier)
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Supplier Comparison"
        description="Evaluate vendor quotations side by side on total cost, delivery lead time, warranty coverage, and service terms."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            {SOURCING_SCENARIO.requestId} · {SOURCING_SCENARIO.quantityToSource}{' '}
            Units
          </Badge>
        }
        actions={
          <Button
            variant={selection ? 'primary' : 'secondary'}
            size="md"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => navigate('/approval-workflow')}
          >
            Approval Workflow
          </Button>
        }
      />

      {/* Confirmation notification after selection */}
      {confirmationQuote && (
        <Toast
          variant="success"
          title={`${confirmationQuote.code} (${confirmationQuote.name}) selected`}
          description={`Saved for ${SOURCING_SCENARIO.requestId} — ${SOURCING_SCENARIO.quantityToSource} Business Laptops at ${formatInr(confirmationQuote.totalPrice)} total. Selection is now shared across pages.`}
          onDismiss={() => setConfirmationQuote(null)}
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<GitPullRequest className="h-3.5 w-3.5" />}
              onClick={() => navigate('/approval-workflow')}
            >
              Proceed to Approval
            </Button>
          }
        />
      )}

      {/* Business Scenario Context Strip */}
      <Card
        padding="md"
        className="border-navy-100 bg-gradient-to-r from-navy-50/70 via-surface to-surface"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow-label text-navy-700">
                Active Sourcing Requirement
              </span>
              <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-navy-800 ring-1 ring-border">
                {SOURCING_SCENARIO.requestId}
              </span>
            </div>
            <h2 className="text-base font-semibold text-ink-primary">
              {SOURCING_SCENARIO.quantityToSource} Additional Business Laptops
            </h2>
            <p className="text-xs text-ink-muted">
              {SOURCING_SCENARIO.department} · {SOURCING_SCENARIO.plantLocation}{' '}
              · {SOURCING_SCENARIO.totalRequested} requested −{' '}
              {SOURCING_SCENARIO.availableInventory} in stock ={' '}
              <span className="font-semibold text-navy-800">
                {SOURCING_SCENARIO.quantityToSource} units to procure
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {selection ? (
              <div className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-success-200 bg-success-50 px-3.5 py-2 text-xs text-success-800">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-success-700"
                  aria-hidden="true"
                />
                <span>
                  Selected:{' '}
                  <span className="font-semibold">
                    {selection.supplier.code}
                  </span>{' '}
                  ({formatInr(selection.supplier.totalPrice)})
                </span>
              </div>
            ) : (
              <Badge variant="warning" size="md" dot>
                No supplier selected yet
              </Badge>
            )}
          </div>
        </div>
      </Card>

      {/* 1. Three Supplier Comparison Cards */}
      <section aria-label="Supplier quotation cards" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="eyebrow-label">Supplier Quotations</h2>
          <span className="text-xs text-ink-muted">
            All totals calculated for {SOURCING_SCENARIO.quantityToSource}{' '}
            Business Laptops
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {SUPPLIER_QUOTES.map((supplier) => {
            const isSelected = selection?.supplier.id === supplier.id
            const savings = maxTotal - supplier.totalPrice

            return (
              <Card
                key={supplier.id}
                padding="md"
                className={cn(
                  'relative flex flex-col justify-between gap-5 transition-all duration-150',
                  isSelected
                    ? 'border-navy-800 bg-navy-50/25 ring-2 ring-navy-800/15 shadow-[var(--shadow-elevated)]'
                    : supplier.isLowestPrice
                      ? 'border-success-200 hover:border-success-500/60 hover:shadow-[var(--shadow-elevated)]'
                      : supplier.isFastestDelivery
                        ? 'border-accent-200 hover:border-accent-400 hover:shadow-[var(--shadow-elevated)]'
                        : 'hover:border-border-strong hover:shadow-[var(--shadow-elevated)]',
                )}
              >
                <div className="space-y-4">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
                    {isSelected && (
                      <Badge variant="navy" size="sm">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Selected
                      </Badge>
                    )}
                    {supplier.isLowestPrice && (
                      <Badge variant="success" size="sm">
                        <Award className="h-3 w-3" aria-hidden="true" />
                        Lowest Price
                      </Badge>
                    )}
                    {supplier.isFastestDelivery && (
                      <Badge variant="info" size="sm">
                        <Zap className="h-3 w-3" aria-hidden="true" />
                        Fastest Delivery
                      </Badge>
                    )}
                    {!supplier.isLowestPrice &&
                      !supplier.isFastestDelivery &&
                      !isSelected && (
                        <Badge variant="neutral" size="sm">
                          Balanced Option
                        </Badge>
                      )}
                  </div>

                  {/* Supplier identity */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wide text-navy-700 uppercase">
                        {supplier.code}
                      </p>
                      <h3 className="mt-0.5 truncate text-lg font-semibold text-ink-primary">
                        {supplier.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                        <MapPin className="h-3 w-3 text-ink-subtle" />
                        {supplier.location}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-surface-subtle px-2 py-1 text-xs font-semibold text-ink-primary tabular-nums">
                      <Star
                        className="h-3.5 w-3.5 fill-warning-500 text-warning-500"
                        aria-hidden="true"
                      />
                      {supplier.rating.toFixed(1)}
                    </div>
                  </div>

                  {/* Total cost hero */}
                  <div
                    className={cn(
                      'rounded-[var(--radius-control)] border p-3.5',
                      supplier.isLowestPrice
                        ? 'border-success-200 bg-success-50/70'
                        : 'border-border-subtle bg-surface-subtle/70',
                    )}
                  >
                    <p className="text-[11px] font-medium text-ink-muted">
                      Total for {supplier.quantity} units
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2">
                      <p className="tabular-nums text-2xl font-bold tracking-tight text-ink-primary">
                        {formatInr(supplier.totalPrice)}
                      </p>
                      {savings > 0 && (
                        <span className="tabular-nums text-[11px] font-semibold text-success-700">
                          Save {formatInr(savings)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 tabular-nums text-xs text-ink-secondary">
                      {formatInr(supplier.unitPrice)} / unit
                    </p>
                  </div>

                  {/* Delivery & Warranty specs */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div
                      className={cn(
                        'rounded-[var(--radius-control)] border p-2.5',
                        supplier.isFastestDelivery
                          ? 'border-accent-200 bg-accent-50/70'
                          : 'border-border-subtle bg-surface',
                      )}
                    >
                      <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <Truck className="h-3 w-3 text-ink-subtle" />
                        Delivery
                      </div>
                      <p
                        className={cn(
                          'mt-0.5 tabular-nums text-sm font-semibold',
                          supplier.isFastestDelivery
                            ? 'text-accent-700'
                            : 'text-ink-primary',
                        )}
                      >
                        {supplier.deliveryDays} days
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-2.5">
                      <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <ShieldCheck className="h-3 w-3 text-ink-subtle" />
                        Warranty
                      </div>
                      <p className="mt-0.5 tabular-nums text-sm font-semibold text-ink-primary">
                        {supplier.warrantyYears} years
                      </p>
                    </div>
                  </div>

                  {/* Highlights */}
                  <ul className="space-y-1.5 pt-1 text-xs text-ink-secondary">
                    {supplier.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-600"
                          aria-hidden="true"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant={isSelected ? 'primary' : 'outline'}
                  size="md"
                  fullWidth
                  leftIcon={isSelected ? <Check className="h-4 w-4" /> : undefined}
                  onClick={() => handleSelectSupplier(supplier)}
                >
                  {isSelected
                    ? `${supplier.code} Selected`
                    : `Select ${supplier.code}`}
                </Button>
              </Card>
            )
          })}
        </div>
      </section>

      {/* 8. AI Recommendation Panel (Clearly Labelled Demo) */}
      <section aria-label="AI recommendation panel">
        <Card
          padding="md"
          className="border-navy-200 bg-gradient-to-br from-navy-900 via-navy-800 to-navy-900 text-white"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white/10 text-accent-300 ring-1 ring-white/15"
                aria-hidden="true"
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-white">
                    AI Sourcing Recommendation
                  </h2>
                  <span className="inline-flex items-center rounded-full border border-accent-300/40 bg-accent-500/20 px-2.5 py-0.5 text-[11px] font-medium text-accent-100">
                    Demonstration Only · Not Real AI
                  </span>
                </div>
                <p className="max-w-3xl text-sm leading-relaxed text-navy-100">
                  {DEMO_AI_RECOMMENDATION.summary}
                </p>
                <p className="max-w-3xl text-xs leading-relaxed text-navy-200">
                  <span className="font-semibold text-white">
                    Schedule alternative:
                  </span>{' '}
                  {DEMO_AI_RECOMMENDATION.alternativeNote}
                </p>

                <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2 lg:grid-cols-4">
                  {DEMO_AI_RECOMMENDATION.criteria.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-[var(--radius-control)] border border-white/10 bg-white/5 px-3 py-2"
                    >
                      <p className="text-[10px] font-medium tracking-wide text-navy-200 uppercase">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-white">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="shrink-0 pl-13 lg:pl-0">
              <Button
                variant="secondary"
                size="md"
                leftIcon={
                  selection?.supplier.id === recommendedSupplier.id ? (
                    <Check className="h-4 w-4 text-success-700" />
                  ) : (
                    <Award className="h-4 w-4 text-navy-800" />
                  )
                }
                onClick={() => handleSelectSupplier(recommendedSupplier)}
              >
                {selection?.supplier.id === recommendedSupplier.id
                  ? 'Supplier B Selected'
                  : 'Select Supplier B'}
              </Button>
            </div>
          </div>
        </Card>
      </section>

      {/* 3, 4, 5. Price, Delivery & Warranty Comparisons */}
      <section
        aria-label="Visual supplier comparisons"
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        {/* Price comparison */}
        <Card padding="md">
          <CardHeader className="mb-3">
            <div className="flex items-center gap-2">
              <IndianRupee className="h-4 w-4 text-success-700" />
              <CardTitle className="text-sm">Price Comparison</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Total quote value (₹ Lakhs) for 80 laptops.
            </CardDescription>
          </CardHeader>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priceChartData}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                barCategoryGap="30%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="code"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  domain={[35, 50]}
                  tickFormatter={(value: number) => `₹${value}L`}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                  content={<PriceTooltip />}
                />
                <Bar dataKey="totalLakhs" radius={[6, 6, 0, 0]} maxBarSize={42}>
                  {priceChartData.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={entry.isLowestPrice ? '#10b981' : '#16315b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-center text-[11px] text-ink-muted">
            <span className="font-semibold text-success-700">Supplier B</span>{' '}
            is lowest at <span className="tabular-nums font-semibold">₹41,60,000</span>
          </p>
        </Card>

        {/* Delivery comparison */}
        <Card padding="md">
          <CardHeader className="mb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent-600" />
              <CardTitle className="text-sm">Delivery Comparison</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Estimated delivery lead time (lower is faster).
            </CardDescription>
          </CardHeader>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deliveryChartData}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                barCategoryGap="30%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="code"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  domain={[0, 30]}
                  tickFormatter={(value: number) => `${value}d`}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                  content={<DeliveryTooltip />}
                />
                <Bar
                  dataKey="deliveryDays"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                >
                  {deliveryChartData.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={entry.isFastestDelivery ? '#2563eb' : '#64748b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-center text-[11px] text-ink-muted">
            <span className="font-semibold text-accent-700">Supplier C</span> is
            fastest at <span className="tabular-nums font-semibold">10 days</span>
          </p>
        </Card>

        {/* Warranty comparison */}
        <Card padding="md" className="flex flex-col">
          <CardHeader className="mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-navy-800" />
              <CardTitle className="text-sm">Warranty Comparison</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Hardware coverage duration and support tier.
            </CardDescription>
          </CardHeader>
          <div className="flex flex-1 flex-col justify-center space-y-4">
            {SUPPLIER_QUOTES.map((quote) => {
              const pct = Math.round((quote.warrantyYears / 3) * 100)
              const isExtended = quote.warrantyYears >= 3
              return (
                <div key={quote.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink-primary">
                      {quote.code}
                    </span>
                    <span
                      className={cn(
                        'tabular-nums font-semibold',
                        isExtended ? 'text-navy-800' : 'text-ink-muted',
                      )}
                    >
                      {quote.warrantyYears} years
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        isExtended ? 'bg-navy-800' : 'bg-ink-subtle',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    {quote.warrantyDetails}
                  </p>
                </div>
              )
            })}
          </div>
        </Card>
      </section>

      {/* 2. Detailed Comparison Table */}
      <section aria-label="Detailed supplier comparison matrix">
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
            <CardTitle>Detailed Comparison Matrix</CardTitle>
            <CardDescription>
              Side-by-side breakdown of commercial, delivery, and compliance
              attributes across all three quotations.
            </CardDescription>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead className="border-b border-border bg-surface-subtle">
                <tr>
                  <th
                    scope="col"
                    className="w-48 px-5 py-3.5 text-left text-[11px] font-semibold tracking-wider text-ink-muted uppercase"
                  >
                    Evaluation Criterion
                  </th>
                  {SUPPLIER_QUOTES.map((quote) => {
                    const isSelected = selection?.supplier.id === quote.id
                    return (
                      <th
                        key={quote.id}
                        scope="col"
                        className={cn(
                          'min-w-[180px] px-5 py-3.5 text-left',
                          isSelected && 'bg-navy-50/80',
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-navy-900">
                            {quote.code}
                          </span>
                          {isSelected && (
                            <Badge variant="navy" size="sm">
                              Selected
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] font-normal text-ink-muted">
                          {quote.name}
                        </p>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Unit Price
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 tabular-nums text-ink-primary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">
                          {formatInr(q.unitPrice)}
                        </span>
                        {q.isLowestPrice && (
                          <Badge variant="success" size="sm">
                            Lowest
                          </Badge>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Quantity
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 tabular-nums text-ink-secondary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      {q.quantity} units
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Total Cost
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 tabular-nums',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      <span
                        className={cn(
                          'font-bold',
                          q.isLowestPrice
                            ? 'text-success-700'
                            : 'text-ink-primary',
                        )}
                      >
                        {formatInr(q.totalPrice)}
                      </span>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Delivery Lead Time
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 tabular-nums text-ink-primary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {q.deliveryDays} days
                        </span>
                        {q.isFastestDelivery && (
                          <Badge variant="info" size="sm">
                            Fastest
                          </Badge>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Warranty Coverage
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 text-ink-secondary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      <span className="font-medium text-ink-primary">
                        {q.warrantyYears} years
                      </span>
                      <p className="text-[11px] text-ink-muted">
                        {q.warrantyDetails}
                      </p>
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    On-Time Fulfillment
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 tabular-nums text-ink-secondary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      {q.onTimeRate}%
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Payment Terms
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 text-ink-secondary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      {q.paymentTerms}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Support SLA
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3 text-xs text-ink-secondary',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      {q.supportSla}
                    </td>
                  ))}
                </tr>

                <tr>
                  <th
                    scope="row"
                    className="px-5 py-3 text-left text-xs font-medium text-ink-muted"
                  >
                    Compliance Status
                  </th>
                  {SUPPLIER_QUOTES.map((q) => (
                    <td
                      key={q.id}
                      className={cn(
                        'px-5 py-3',
                        selection?.supplier.id === q.id && 'bg-navy-50/40',
                      )}
                    >
                      <Badge
                        variant={
                          q.complianceStatus === 'Preferred'
                            ? 'navy'
                            : 'neutral'
                        }
                        size="sm"
                        dot
                      >
                        {q.complianceStatus}
                      </Badge>
                    </td>
                  ))}
                </tr>

                <tr className="bg-surface-subtle/50">
                  <th
                    scope="row"
                    className="px-5 py-3.5 text-left text-xs font-semibold text-ink-primary"
                  >
                    Selection
                  </th>
                  {SUPPLIER_QUOTES.map((q) => {
                    const isSelected = selection?.supplier.id === q.id
                    return (
                      <td
                        key={q.id}
                        className={cn(
                          'px-5 py-3.5',
                          isSelected && 'bg-navy-50/60',
                        )}
                      >
                        <Button
                          variant={isSelected ? 'primary' : 'secondary'}
                          size="sm"
                          leftIcon={
                            isSelected ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : undefined
                          }
                          onClick={() => handleSelectSupplier(q)}
                        >
                          {isSelected ? 'Selected' : `Select ${q.code}`}
                        </Button>
                      </td>
                    )
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      </section>
    </div>
  )
}
