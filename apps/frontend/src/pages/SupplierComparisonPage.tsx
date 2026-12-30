import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  GitPullRequest,
  RefreshCw,
  ShieldCheck,
  Truck,
  Zap,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Modal,
  PageHeader,
  Select,
  Toast,
} from '../components/common'
import { cn } from '../components/common/cn'
import { formatInr, SUPPLIER_QUOTES } from '../data'
import { useAuth, useSupplierSelection } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendProcurementRequest,
  QuoteCompareResponse,
  SelectOption,
  SupplierQuote,
} from '../types'

function mapBackendQuotesToUi(res: QuoteCompareResponse): SupplierQuote[] {
  const minTotal = Math.min(...res.quotes.map((q) => q.total_price))
  const minDays = Math.min(...res.quotes.map((q) => q.delivery_time_days))

  return res.quotes.map((q, index) => ({
    id: q.supplier_id,
    code:
      q.supplier === 'Supplier A' ||
      q.supplier === 'Supplier B' ||
      q.supplier === 'Supplier C'
        ? q.supplier
        : ((`Supplier ${String.fromCharCode(65 + index)}`) as
            | 'Supplier A'
            | 'Supplier B'
            | 'Supplier C'),
    name: q.supplier,
    location: 'Backend Quote Feed',
    unitPrice: q.unit_price,
    quantity: res.quantity,
    totalPrice: q.total_price,
    deliveryDays: q.delivery_time_days,
    warrantyYears: q.warranty_years,
    warrantyDetails: `${q.warranty_years}-year OEM warranty`,
    rating: 4.6,
    onTimeRate: 95,
    paymentTerms: 'Net 30',
    supportSla: 'Enterprise SLA',
    complianceStatus: 'Preferred',
    highlights: [
      `Unit price: ${formatInr(q.unit_price)}`,
      `Delivery: ${q.delivery_time_days} days`,
      `Warranty: ${q.warranty_years} years`,
    ],
    isLowestPrice: q.total_price === minTotal,
    isFastestDelivery: q.delivery_time_days === minDays,
  }))
}

export function SupplierComparisonPage() {
  const navigate = useNavigate()
  const { token } = useAuth()
  const { selection, selectSupplier } = useSupplierSelection()

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])
  const [selectedRequestId, setSelectedRequestId] = useState<string>('')
  const [backendCompare, setBackendCompare] =
    useState<QuoteCompareResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [usingFallback, setUsingFallback] = useState(false)

  const [pendingConfirm, setPendingConfirm] = useState<SupplierQuote | null>(
    null,
  )
  const [confirmedQuote, setConfirmedQuote] = useState<SupplierQuote | null>(
    null,
  )

  const loadComparison = useCallback(
    async (reqId: string, materialCode: string, qty: number) => {
      setIsLoading(true)
      setApiError(null)
      try {
        const res = await procurementApi.compareQuotes({
          request_id: reqId,
          material_code: materialCode,
          quantity: qty > 0 ? qty : 80,
        })
        setBackendCompare(res)
        setUsingFallback(false)
      } catch (err) {
        const apiErr = err as ApiErrorShape
        setBackendCompare(null)
        setUsingFallback(true)
        setApiError(
          apiErr.message || 'Unable to load backend supplier quotations.',
        )
      } finally {
        setIsLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    void procurementApi
      .listRequests()
      .then((list) => {
        setRequests(list)
        if (list.length > 0) {
          const first = list[0]
          setSelectedRequestId(first.id)
          const qty =
            first.shortage_quantity > 0
              ? first.shortage_quantity
              : first.requested_quantity
          void loadComparison(first.id, first.material_code, qty)
        } else {
          void loadComparison('demo-pr-80', 'MAT-LAPTOP-001', 80)
        }
      })
      .catch(() => {
        void loadComparison('demo-pr-80', 'MAT-LAPTOP-001', 80)
      })
  }, [token, loadComparison])

  const requestOptions: ReadonlyArray<SelectOption> = useMemo(() => {
    if (requests.length === 0) {
      return [
        {
          label: 'Demo Scenario — 80 Business Laptops (MAT-LAPTOP-001)',
          value: 'demo-pr-80',
        },
      ]
    }
    return requests.map((r) => ({
      label: `${r.id.slice(0, 8)} · ${r.item_name} (Shortage: ${r.shortage_quantity})`,
      value: r.id,
    }))
  }, [requests])

  const quotes: SupplierQuote[] = useMemo(() => {
    if (backendCompare && backendCompare.quotes.length > 0) {
      return mapBackendQuotesToUi(backendCompare)
    }
    return [...SUPPLIER_QUOTES]
  }, [backendCompare])

  const maxTotal = Math.max(...quotes.map((q) => q.totalPrice))

  const handleRequestChange = (nextId: string) => {
    setSelectedRequestId(nextId)
    const found = requests.find((r) => r.id === nextId)
    if (found) {
      const qty =
        found.shortage_quantity > 0
          ? found.shortage_quantity
          : found.requested_quantity
      void loadComparison(found.id, found.material_code, qty)
    }
  }

  const handleConfirmSelection = () => {
    if (!pendingConfirm) return
    selectSupplier(pendingConfirm)
    setConfirmedQuote(pendingConfirm)
    setPendingConfirm(null)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Supplier Comparison"
        description="Compare vendor quotations from POST /api/v1/quotes/compare. Human confirmation is required before selecting a supplier."
        divider={false}
        badge={
          <Badge variant={usingFallback ? 'warning' : 'success'} size="sm" dot>
            {usingFallback
              ? 'Illustrative Demo Fallback'
              : 'Live Backend Quotations'}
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

      {confirmedQuote && (
        <Toast
          variant="success"
          title={`${confirmedQuote.name} selected`}
          description={`Confirmed ${confirmedQuote.name} (${formatInr(confirmedQuote.totalPrice)}) for ${confirmedQuote.quantity} units.`}
          onDismiss={() => setConfirmedQuote(null)}
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<GitPullRequest className="h-3.5 w-3.5" />}
              onClick={() => navigate('/approval-workflow')}
            >
              Go to Approvals
            </Button>
          }
        />
      )}

      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-warning-200 bg-warning-50 px-4 py-3 text-xs text-warning-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning-700" />
          <span>
            Backend quote comparison unavailable ({apiError}). Displaying
            clearly labelled illustrative fallback quotations for 80 laptops.
          </span>
        </div>
      )}

      {/* Request selector */}
      <Card padding="md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-md">
            <Select
              label="Procurement Request"
              options={requestOptions}
              value={selectedRequestId || 'demo-pr-80'}
              onChange={(e) => handleRequestChange(e.target.value)}
            />
          </div>
          <Button
            variant="secondary"
            size="md"
            isLoading={isLoading}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => {
              const found = requests.find((r) => r.id === selectedRequestId)
              if (found) {
                const qty =
                  found.shortage_quantity > 0
                    ? found.shortage_quantity
                    : found.requested_quantity
                void loadComparison(found.id, found.material_code, qty)
              } else {
                void loadComparison('demo-pr-80', 'MAT-LAPTOP-001', 80)
              }
            }}
          >
            Refresh Quotes
          </Button>
        </div>
      </Card>

      {/* Three Supplier Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {quotes.map((supplier) => {
          const isSelected = selection?.supplier.id === supplier.id
          const savings = maxTotal - supplier.totalPrice

          return (
            <Card
              key={supplier.id}
              padding="md"
              className={cn(
                'flex flex-col justify-between gap-4',
                isSelected && 'border-navy-800 ring-2 ring-navy-800/15',
              )}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-1.5 min-h-[24px]">
                  {isSelected && (
                    <Badge variant="navy" size="sm">
                      <Check className="h-3 w-3" />
                      Selected
                    </Badge>
                  )}
                  {supplier.isLowestPrice && (
                    <Badge variant="success" size="sm">
                      <Award className="h-3 w-3" />
                      Lowest Price
                    </Badge>
                  )}
                  {supplier.isFastestDelivery && (
                    <Badge variant="info" size="sm">
                      <Zap className="h-3 w-3" />
                      Fastest Delivery
                    </Badge>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-navy-700 uppercase">
                    {supplier.id}
                  </p>
                  <h3 className="text-lg font-semibold text-ink-primary">
                    {supplier.name}
                  </h3>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle p-3.5">
                  <p className="text-[11px] text-ink-muted">
                    Total for {supplier.quantity} units
                  </p>
                  <div className="mt-0.5 flex items-baseline justify-between gap-2">
                    <p className="tabular-nums text-2xl font-bold text-ink-primary">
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

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[var(--radius-control)] border border-border-subtle p-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                      <Truck className="h-3 w-3" />
                      Delivery
                    </div>
                    <p className="mt-0.5 tabular-nums text-sm font-semibold text-ink-primary">
                      {supplier.deliveryDays} days
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border-subtle p-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-ink-muted">
                      <ShieldCheck className="h-3 w-3" />
                      Warranty
                    </div>
                    <p className="mt-0.5 tabular-nums text-sm font-semibold text-ink-primary">
                      {supplier.warrantyYears} years
                    </p>
                  </div>
                </div>
              </div>

              <Button
                variant={isSelected ? 'primary' : 'outline'}
                fullWidth
                leftIcon={isSelected ? <Check className="h-4 w-4" /> : undefined}
                onClick={() => setPendingConfirm(supplier)}
              >
                {isSelected ? 'Selected' : `Select ${supplier.name}`}
              </Button>
            </Card>
          )
        })}
      </div>

      {/* Detailed Comparison Matrix */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border-subtle px-5 py-4">
          <CardTitle>Detailed Quotation Comparison</CardTitle>
          <CardDescription>
            Human selection required — AI highlights cost, delivery, and
            warranty trade-offs without auto-selecting.
          </CardDescription>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="border-b border-border bg-surface-subtle">
              <tr>
                <th className="px-5 py-3 text-left text-xs font-semibold text-ink-muted uppercase">
                  Metric
                </th>
                {quotes.map((q) => (
                  <th
                    key={q.id}
                    className="px-5 py-3 text-left text-xs font-semibold text-navy-900"
                  >
                    {q.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr>
                <td className="px-5 py-3 text-xs font-medium text-ink-muted">
                  Unit Price
                </td>
                {quotes.map((q) => (
                  <td key={q.id} className="px-5 py-3 tabular-nums font-medium">
                    {formatInr(q.unitPrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3 text-xs font-medium text-ink-muted">
                  Total Cost ({quotes[0]?.quantity ?? 80} units)
                </td>
                {quotes.map((q) => (
                  <td key={q.id} className="px-5 py-3 tabular-nums font-bold">
                    {formatInr(q.totalPrice)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3 text-xs font-medium text-ink-muted">
                  Delivery Lead Time
                </td>
                {quotes.map((q) => (
                  <td key={q.id} className="px-5 py-3 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-ink-subtle" />
                      {q.deliveryDays} days
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-5 py-3 text-xs font-medium text-ink-muted">
                  Warranty
                </td>
                {quotes.map((q) => (
                  <td key={q.id} className="px-5 py-3 tabular-nums">
                    {q.warrantyYears} years
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Human Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingConfirm)}
        onClose={() => setPendingConfirm(null)}
        size="md"
        title="Confirm Supplier Selection"
        description="Human sign-off required to record supplier choice."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingConfirm(null)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              onClick={handleConfirmSelection}
            >
              Confirm Selection
            </Button>
          </>
        }
      >
        {pendingConfirm && (
          <div className="space-y-3 text-xs">
            <p className="text-sm text-ink-primary">
              Confirm selecting{' '}
              <span className="font-semibold">{pendingConfirm.name}</span> for{' '}
              <span className="font-semibold tabular-nums">
                {pendingConfirm.quantity} units
              </span>
              ?
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle p-3">
              <div>
                <span className="text-ink-muted">Total Cost</span>
                <p className="font-semibold tabular-nums text-ink-primary">
                  {formatInr(pendingConfirm.totalPrice)}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Delivery</span>
                <p className="font-semibold tabular-nums text-ink-primary">
                  {pendingConfirm.deliveryDays} days
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Warranty</span>
                <p className="font-semibold tabular-nums text-ink-primary">
                  {pendingConfirm.warrantyYears} years
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
