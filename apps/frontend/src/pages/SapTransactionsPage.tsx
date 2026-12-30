import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Info,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Toast,
} from '../components/common'
import { useAuth, useSupplierSelection } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendProcurementRequest,
  ERPTransactionResponse,
  PurchaseRequisitionResponse,
  SelectOption,
} from '../types'

export function SapTransactionsPage() {
  const { token } = useAuth()
  const { selection } = useSupplierSelection()

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])
  const [selectedRequestId, setSelectedRequestId] = useState('')
  const [supplierId, setSupplierId] = useState(
    selection?.supplier.id ?? 'SUP-02',
  )
  const [simulateFailure, setSimulateFailure] = useState(false)

  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [prResult, setPrResult] = useState<PurchaseRequisitionResponse | null>(
    null,
  )
  const [verifiedTx, setVerifiedTx] = useState<ERPTransactionResponse | null>(
    null,
  )

  const loadRequests = useCallback(async () => {
    setIsLoading(true)
    setApiError(null)
    try {
      const list = await procurementApi.listRequests()
      setRequests(list)
      setSelectedRequestId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? ''),
      )
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setApiError(apiErr.message || 'Failed to load procurement requests.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadRequests()
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, loadRequests])

  const activeRequest = useMemo(
    () => requests.find((r) => r.id === selectedRequestId) ?? requests[0] ?? null,
    [requests, selectedRequestId],
  )

  const requestOptions: ReadonlyArray<SelectOption> = useMemo(
    () =>
      requests.map((r) => ({
        label: `${r.id.slice(0, 8)} · ${r.item_name} (${r.status})`,
        value: r.id,
      })),
    [requests],
  )

  const handleCreatePR = async () => {
    if (!activeRequest) return
    setIsCreating(true)
    setApiError(null)
    setVerifiedTx(null)

    try {
      const res = await procurementApi.createPurchaseRequisition(
        {
          request_id: activeRequest.id,
          supplier_id: supplierId.trim() || 'SUP-02',
          simulate_failure: simulateFailure,
        },
        activeRequest.id,
      )
      setPrResult(res)
      await loadRequests()
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setPrResult(null)
      setApiError(
        apiErr.message || 'Failed to create simulated SAP purchase requisition.',
      )
    } finally {
      setIsCreating(false)
    }
  }

  const handleVerifyTx = async (transactionId: string) => {
    setIsVerifying(true)
    setApiError(null)
    try {
      const res = await procurementApi.verifyErpTransaction(transactionId)
      setVerifiedTx(res)
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setApiError(apiErr.message || 'Unable to verify ERP transaction.')
    } finally {
      setIsVerifying(false)
    }
  }

  const effectiveTxId =
    prResult?.transaction_id ?? activeRequest?.erp_transaction_id ?? null

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance & ERP"
        title="Purchase Requisition (Simulated SAP)"
        description="Issue and verify simulated SAP purchase requisitions via POST /api/v1/erp/purchase-requisition after both Finance and Management approvals."
        divider={false}
        badge={
          <Badge variant="warning" size="sm">
            Mock SAP Adapter · Simulated
          </Badge>
        }
        actions={
          <Button
            variant="secondary"
            size="md"
            leftIcon={
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              />
            }
            onClick={() => void loadRequests()}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-info-200 bg-info-50/70 px-4 py-3 text-xs text-info-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-700" />
        <p>
          <span className="font-semibold">Simulated SAP Integration:</span>{' '}
          Transactions are processed by the backend&apos;s{' '}
          <code className="font-mono">MockERPAdapter</code>. Success is
          displayed only after backend confirmation.
        </p>
      </div>

      {prResult && (
        <Toast
          variant="success"
          title={`Simulated SAP PR ${prResult.transaction_id} ${prResult.idempotent_replay ? '(Idempotent Replay)' : 'Created'}`}
          description={`Status: ${prResult.status} · Shortage quantity: ${prResult.shortage_quantity}`}
          onDismiss={() => setPrResult(null)}
        />
      )}

      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />
          <span>{apiError}</span>
        </div>
      )}

      {!activeRequest ? (
        <Card padding="md">
          <EmptyState
            bordered={false}
            title="No procurement requests found"
            description="Create and approve a procurement request before issuing a simulated SAP purchase requisition."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card padding="md" className="space-y-4 lg:col-span-7">
            <CardHeader border>
              <CardTitle>Create Simulated SAP Purchase Requisition</CardTitle>
              <CardDescription>
                Requires both Finance and Management approvals to be{' '}
                <code className="font-mono">APPROVED</code>.
              </CardDescription>
            </CardHeader>

            <div className="space-y-4">
              <Select
                label="Procurement Request"
                options={requestOptions}
                value={activeRequest.id}
                onChange={(e) => {
                  setSelectedRequestId(e.target.value)
                  setPrResult(null)
                  setVerifiedTx(null)
                  setApiError(null)
                }}
              />

              <Input
                label="Selected Supplier ID"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                helperText={
                  selection
                    ? `Synced from Supplier Comparison: ${selection.supplier.name}`
                    : 'Enter supplier ID (e.g. SUP-02 or SUP-DELL-01)'
                }
              />

              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                />
                Simulate ERP failure (tests 502 Bad Gateway handling)
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
                <Button
                  variant="primary"
                  isLoading={isCreating}
                  loadingText="Posting to Mock SAP..."
                  leftIcon={<Database className="h-4 w-4" />}
                  onClick={() => void handleCreatePR()}
                >
                  Create Purchase Requisition
                </Button>
              </div>
            </div>
          </Card>

          <Card padding="md" className="space-y-4 lg:col-span-5">
            <CardHeader border>
              <CardTitle>Approval &amp; ERP Status</CardTitle>
              <CardDescription>
                Live state for request {activeRequest.id.slice(0, 8)}
              </CardDescription>
            </CardHeader>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Request Status</span>
                <Badge variant="navy" size="sm" dot>
                  {activeRequest.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Finance Approval</span>
                <Badge
                  variant={
                    activeRequest.approvals?.finance?.decision === 'APPROVED'
                      ? 'success'
                      : 'warning'
                  }
                  size="sm"
                >
                  {activeRequest.approvals?.finance?.decision ?? 'PENDING'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Management Approval</span>
                <Badge
                  variant={
                    activeRequest.approvals?.management?.decision === 'APPROVED'
                      ? 'success'
                      : 'warning'
                  }
                  size="sm"
                >
                  {activeRequest.approvals?.management?.decision ?? 'PENDING'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Shortage Quantity</span>
                <span className="font-semibold tabular-nums">
                  {activeRequest.shortage_quantity} units
                </span>
              </div>
            </div>

            {effectiveTxId && (
              <div className="space-y-3 rounded-[var(--radius-control)] border border-success-200 bg-success-50 p-3.5 text-xs text-success-800">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-success-700" />
                  Simulated SAP Reference
                </div>
                <p className="font-mono text-sm font-bold">{effectiveTxId}</p>
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={isVerifying}
                  leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                  onClick={() => void handleVerifyTx(effectiveTxId)}
                >
                  Verify Transaction
                </Button>
                {verifiedTx && (
                  <p className="text-[11px] font-medium">
                    Verified via {verifiedTx.erp_system}:{' '}
                    <span className="font-bold">{verifiedTx.status}</span>
                  </p>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
