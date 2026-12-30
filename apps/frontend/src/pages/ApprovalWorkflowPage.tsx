import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
  PageHeader,
  Textarea,
  Toast,
} from '../components/common'
import { cn } from '../components/common/cn'
import { useAuth } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendProcurementRequest,
  StatusVariant,
} from '../types'

interface PendingAction {
  stage: 'finance' | 'management'
  decision: 'APPROVED' | 'REJECTED'
}

const REQUEST_STATUS_VARIANT: Record<string, StatusVariant> = {
  PENDING_APPROVAL: 'warning',
  FINANCE_APPROVED: 'info',
  MANAGEMENT_APPROVED: 'info',
  APPROVED: 'navy',
  PR_CREATED: 'success',
  REJECTED: 'danger',
}

export function ApprovalWorkflowPage() {
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])
  const [selectedId, setSelectedId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [comments, setComments] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [toast, setToast] = useState<{
    variant: 'success' | 'danger'
    title: string
    description: string
  } | null>(null)

  const fetchRequests = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const list = await procurementApi.listRequests()
      setRequests(list)
      setSelectedId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? ''),
      )
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setLoadError(apiErr.message || 'Failed to load approval queue.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void fetchRequests()
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, fetchRequests])

  const activeRequest = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? requests[0] ?? null,
    [requests, selectedId],
  )

  const canFinanceApprove =
    user?.role === 'finance' || user?.role === 'admin'
  const canManagementApprove =
    user?.role === 'management' || user?.role === 'admin'

  const handleConfirmDecision = async () => {
    if (!pendingAction || !activeRequest) return
    setIsSubmitting(true)
    setActionError(null)

    try {
      const payload = {
        request_id: activeRequest.id,
        decision: pendingAction.decision,
        comments: comments.trim() || undefined,
      }

      const res =
        pendingAction.stage === 'finance'
          ? await procurementApi.approveFinance(payload)
          : await procurementApi.approveManagement(payload)

      setToast({
        variant: res.decision === 'APPROVED' ? 'success' : 'danger',
        title: `${res.approval_type.toUpperCase()} ${res.decision}`,
        description: `Request ${res.request_id.slice(0, 8)} status is now ${res.request_status}.`,
      })

      setPendingAction(null)
      setComments('')
      await fetchRequests()
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setActionError(
        apiErr.message || 'Approval request was rejected by backend.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance & ERP"
        title="Approval Workflow"
        description="Role-enforced Finance & Management approvals connected to /api/v1/approvals/finance and /api/v1/approvals/management."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            Active Role: {user?.role ?? 'unknown'}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                />
              }
              onClick={() => void fetchRequests()}
            >
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/sap-transactions')}
            >
              Purchase Requisition
            </Button>
          </>
        }
      />

      {toast && (
        <Toast
          variant={toast.variant}
          title={toast.title}
          description={toast.description}
          onDismiss={() => setToast(null)}
        />
      )}

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {!activeRequest ? (
        <Card padding="md">
          <EmptyState
            bordered={false}
            title="No requests in approval queue"
            description="Create a procurement request as Employee, then switch role to Finance or Management to approve."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/procurement-requests')}
              >
                Go to Procurement Requests
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Request Selector */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {requests.map((req) => (
              <button
                key={req.id}
                type="button"
                onClick={() => setSelectedId(req.id)}
                className={cn(
                  'focus-ring flex flex-col gap-1.5 rounded-[var(--radius-card)] border p-4 text-left transition-all',
                  req.id === activeRequest.id
                    ? 'border-navy-800 bg-navy-50/40 ring-1 ring-navy-800/15'
                    : 'border-border bg-surface hover:border-border-strong',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-800">
                    {req.id.slice(0, 8)}
                  </span>
                  <Badge
                    variant={REQUEST_STATUS_VARIANT[req.status] ?? 'neutral'}
                    size="sm"
                    dot
                  >
                    {req.status}
                  </Badge>
                </div>
                <p className="truncate text-sm font-semibold text-ink-primary">
                  {req.item_name}
                </p>
                <p className="text-xs text-ink-muted tabular-nums">
                  Req: {req.requested_quantity} · Shortage:{' '}
                  {req.shortage_quantity}
                </p>
              </button>
            ))}
          </div>

          {/* Active Request Summary */}
          <Card padding="md">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-navy-800">
                  {activeRequest.id}
                </p>
                <h2 className="text-lg font-semibold text-ink-primary">
                  {activeRequest.item_name}
                </h2>
                <p className="text-xs text-ink-muted">
                  Material: {activeRequest.material_code} · Requested:{' '}
                  {activeRequest.requested_quantity} · Shortage:{' '}
                  {activeRequest.shortage_quantity}
                </p>
              </div>
              <Badge
                variant={
                  REQUEST_STATUS_VARIANT[activeRequest.status] ?? 'neutral'
                }
                size="md"
                dot
              >
                {activeRequest.status}
              </Badge>
            </div>

            {activeRequest.status === 'REJECTED' && (
              <div className="mt-4 flex items-center gap-2 rounded-[var(--radius-control)] border border-danger-200 bg-danger-50 px-3.5 py-2.5 text-xs text-danger-800">
                <XCircle className="h-4 w-4 shrink-0" />
                <span>
                  This request is rejected and locked — further approvals are
                  blocked by the backend.
                </span>
              </div>
            )}
          </Card>

          {/* Two Approval Stages */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {(['finance', 'management'] as const).map((stageKey) => {
              const entry = activeRequest.approvals?.[stageKey]
              const isApproved = entry?.decision === 'APPROVED'
              const isRejected = entry?.decision === 'REJECTED'
              const isRoleAllowed =
                stageKey === 'finance'
                  ? canFinanceApprove
                  : canManagementApprove
              const isSelfRequest = user?.id === activeRequest.requester_id
              const canSubmit =
                !entry && activeRequest.status !== 'REJECTED'

              return (
                <Card key={stageKey} padding="md" className="space-y-4">
                  <CardHeader border>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="capitalize">
                        {stageKey} Approval
                      </CardTitle>
                      <Badge
                        variant={
                          isApproved
                            ? 'success'
                            : isRejected
                              ? 'danger'
                              : 'warning'
                        }
                        size="sm"
                        dot
                      >
                        {entry?.decision ?? 'PENDING'}
                      </Badge>
                    </div>
                    <CardDescription>
                      Requires role:{' '}
                      <code className="font-mono">{stageKey}</code> or{' '}
                      <code className="font-mono">admin</code>
                    </CardDescription>
                  </CardHeader>

                  {entry ? (
                    <div className="space-y-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                        {isApproved ? (
                          <Check className="h-4 w-4 text-success-700" />
                        ) : (
                          <XCircle className="h-4 w-4 text-danger-700" />
                        )}
                        Decision: {entry.decision}
                      </div>
                      <p className="text-ink-muted">
                        Approver ID:{' '}
                        <span className="font-mono">{entry.approver_id}</span>
                      </p>
                      {entry.comments && (
                        <p className="text-ink-secondary">
                          Comments: {entry.comments}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <Clock className="h-4 w-4 text-ink-subtle" />
                        <span>Awaiting {stageKey} decision</span>
                      </div>
                      {(!isRoleAllowed || isSelfRequest) && (
                        <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-warning-200 bg-warning-50 px-3 py-2 text-[11px] text-warning-800">
                          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            {isSelfRequest
                              ? 'Self-approval is blocked by backend policy.'
                              : `Current role (${user?.role}) cannot approve ${stageKey} stage; backend will return 403 Forbidden.`}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {canSubmit && (
                    <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
                      <Button
                        variant="danger"
                        size="sm"
                        leftIcon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setActionError(null)
                          setComments('')
                          setPendingAction({
                            stage: stageKey,
                            decision: 'REJECTED',
                          })
                        }}
                      >
                        Reject
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setActionError(null)
                          setComments('')
                          setPendingAction({
                            stage: stageKey,
                            decision: 'APPROVED',
                          })
                        }}
                      >
                        Approve
                      </Button>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        size="md"
        title={
          pendingAction
            ? `Confirm ${pendingAction.stage.toUpperCase()} ${pendingAction.decision}`
            : undefined
        }
        description={activeRequest?.item_name}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setPendingAction(null)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant={
                pendingAction?.decision === 'APPROVED' ? 'primary' : 'danger'
              }
              isLoading={isSubmitting}
              onClick={() => void handleConfirmDecision()}
            >
              Confirm {pendingAction?.decision}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {actionError && (
            <div
              role="alert"
              className="rounded-[var(--radius-control)] border border-danger-200 bg-danger-50 px-3 py-2 text-xs text-danger-800"
            >
              {actionError}
            </div>
          )}
          <Textarea
            label="Approver Comments"
            rows={3}
            placeholder="Add budget verification or approval notes..."
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}
