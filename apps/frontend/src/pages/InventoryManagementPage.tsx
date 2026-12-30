import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Layers,
  RefreshCw,
  Scale,
  Search,
  Warehouse,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  StatCard,
} from '../components/common'
import { useAuth } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendProcurementRequest,
  InventoryCheckResponse,
} from '../types'

export function InventoryManagementPage() {
  const navigate = useNavigate()
  const { token } = useAuth()

  const [materialCode, setMaterialCode] = useState('MAT-LAPTOP-001')
  const [requestedQty, setRequestedQty] = useState('100')
  const [checkResult, setCheckResult] = useState<InventoryCheckResponse | null>(
    null,
  )
  const [isChecking, setIsChecking] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])

  const runInventoryCheck = useCallback(
    async (code: string, qty: number) => {
      setIsChecking(true)
      setCheckError(null)
      try {
        const res = await procurementApi.checkInventory({
          material_code: code.trim(),
          requested_quantity: qty,
        })
        setCheckResult(res)
      } catch (err) {
        const apiErr = err as ApiErrorShape
        setCheckResult(null)
        setCheckError(apiErr.message || 'Failed to check warehouse inventory.')
      } finally {
        setIsChecking(false)
      }
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void runInventoryCheck('MAT-LAPTOP-001', 100)
        void procurementApi
          .listRequests()
          .then((list) => {
            if (!cancelled) setRequests(list)
          })
          .catch(() => {
            if (!cancelled) setRequests([])
          })
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, runInventoryCheck])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const qty = Number.parseInt(requestedQty, 10)
    if (!materialCode.trim() || Number.isNaN(qty) || qty <= 0) {
      setCheckError('Enter a valid material code and positive quantity.')
      return
    }
    void runInventoryCheck(materialCode, qty)
  }

  const coveragePercent =
    checkResult && checkResult.requested_quantity > 0
      ? Math.min(
          100,
          Math.round(
            (checkResult.available_quantity / checkResult.requested_quantity) *
              100,
          ),
        )
      : 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Inventory Management"
        description="Verify live mock-ERP warehouse inventory and calculate exact procurement shortages via POST /api/v1/inventory/check."
        divider={false}
        badge={
          checkResult ? (
            <Badge
              variant={checkResult.shortage_quantity > 0 ? 'danger' : 'success'}
              size="sm"
              dot
            >
              {checkResult.shortage_quantity > 0
                ? `Shortage: ${checkResult.shortage_quantity}`
                : 'Sufficient Stock'}
            </Badge>
          ) : undefined
        }
        actions={
          <Button
            variant="primary"
            size="md"
            leftIcon={<Scale className="h-4 w-4" />}
            onClick={() => navigate('/supplier-comparison')}
          >
            Compare Suppliers
          </Button>
        }
      />

      {checkError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />
          <span>{checkError}</span>
        </div>
      )}

      {/* Live Inventory Check Form */}
      <Card padding="md">
        <CardHeader border>
          <CardTitle>Check Material Availability</CardTitle>
          <CardDescription>
            Query backend mock ERP stock for any material code (demo scenario:
            MAT-LAPTOP-001 with 100 requested).
          </CardDescription>
        </CardHeader>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <Input
              label="Material Code"
              value={materialCode}
              onChange={(e) => setMaterialCode(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              placeholder="MAT-LAPTOP-001"
            />
          </div>
          <div className="sm:col-span-4">
            <Input
              label="Requested Quantity"
              type="number"
              min={1}
              step={1}
              value={requestedQty}
              onChange={(e) => setRequestedQty(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={isChecking}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Check Stock
            </Button>
          </div>
        </form>
      </Card>

      {/* Summary Cards from Backend Response */}
      {checkResult && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Requested Quantity"
              value={checkResult.requested_quantity}
              variant="navy"
              caption={checkResult.material_code}
              icon={<Layers className="h-5 w-5" />}
            />
            <StatCard
              title="Available Inventory"
              value={checkResult.available_quantity}
              variant="success"
              caption={`Warehouse ${checkResult.warehouse}`}
              icon={<Boxes className="h-5 w-5" />}
            />
            <StatCard
              title="Shortage Quantity"
              value={checkResult.shortage_quantity}
              variant={checkResult.shortage_quantity > 0 ? 'danger' : 'success'}
              caption="Net units to procure"
              icon={
                checkResult.shortage_quantity > 0 ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <CheckCircle2 className="h-5 w-5" />
                )
              }
            />
            <StatCard
              title="Warehouse"
              value={checkResult.warehouse}
              variant="info"
              caption={`${coveragePercent}% stock coverage`}
              icon={<Warehouse className="h-5 w-5" />}
            />
          </div>

          {checkResult.shortage_quantity > 0 && (
            <Card
              padding="md"
              className="border-danger-200 bg-gradient-to-r from-danger-50/80 via-warning-50/40 to-surface"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="danger" size="sm" dot>
                      Shortage Detected
                    </Badge>
                    <span className="font-mono text-xs font-semibold text-navy-800">
                      {checkResult.material_code}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {checkResult.shortage_quantity} units short of{' '}
                    {checkResult.requested_quantity} requested (
                    {checkResult.available_quantity} available in{' '}
                    {checkResult.warehouse})
                  </p>
                  <div className="h-2 max-w-md overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-success-500"
                      style={{ width: `${coveragePercent}%` }}
                    />
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Scale className="h-4 w-4" />}
                  onClick={() => navigate('/supplier-comparison')}
                >
                  Source {checkResult.shortage_quantity} Units
                </Button>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Active Request Inventory Snapshots */}
      {requests.length > 0 && (
        <Card padding="md">
          <CardHeader border>
            <CardTitle>Active Request Inventory Breakdown</CardTitle>
            <CardDescription>
              Shortage values calculated at request creation time.
            </CardDescription>
          </CardHeader>
          <div className="divide-y divide-border-subtle">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-ink-primary">
                    {req.item_name}
                  </p>
                  <p className="font-mono text-xs text-ink-muted">
                    {req.id.slice(0, 8)} · {req.material_code}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs tabular-nums">
                  <span>
                    Requested:{' '}
                    <strong className="text-ink-primary">
                      {req.requested_quantity}
                    </strong>
                  </span>
                  <span>
                    Available:{' '}
                    <strong className="text-success-700">
                      {req.available_inventory}
                    </strong>
                  </span>
                  <Badge
                    variant={req.shortage_quantity > 0 ? 'warning' : 'success'}
                    size="sm"
                  >
                    Shortage: {req.shortage_quantity}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
