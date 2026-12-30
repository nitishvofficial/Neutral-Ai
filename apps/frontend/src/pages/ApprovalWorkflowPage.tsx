import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Info,
  Lock,
  MessageSquare,
  Package,
  RotateCcw,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import {
  ActivityTimeline,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
  Textarea,
  Toast,
} from '../components/common'
import { cn } from '../components/common/cn'
import {
  deriveOverallApprovalStatus,
  formatInr,
  INITIAL_APPROVAL_REQUESTS,
  OVERALL_STATUS_VARIANT,
  STAGE_STATUS_VARIANT,
} from '../data'
import { useSupplierSelection } from '../hooks'
import type {
  ActivityTimelineItem,
  ApprovalRequestRecord,
  ApprovalStageId,
  ApprovalStageState,
} from '../types'

interface PendingDecision {
  stageId: ApprovalStageId
  action: 'approve' | 'reject'
}

function formatNowShort(): string {
  const now = new Date()
  const dayMonth = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  })
  const time = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
  return `${dayMonth}, ${time}`
}

function cloneInitialRequests(): ApprovalRequestRecord[] {
  return INITIAL_APPROVAL_REQUESTS.map((req) => ({
    ...req,
    financeStage: { ...req.financeStage },
    managementStage: { ...req.managementStage },
    history: req.history.map((item) => ({ ...item })),
  }))
}

export function ApprovalWorkflowPage() {
  const navigate = useNavigate()
  const { selection } = useSupplierSelection()

  const [records, setRecords] = useState<ApprovalRequestRecord[]>(() =>
    cloneInitialRequests(),
  )
  const [activeId, setActiveId] = useState<string>(
    INITIAL_APPROVAL_REQUESTS[0].id,
  )

  const [pendingDecision, setPendingDecision] =
    useState<PendingDecision | null>(null)
  const [decisionComment, setDecisionComment] = useState('')
  const [commentError, setCommentError] = useState('')
  const [toastInfo, setToastInfo] = useState<{
    variant: 'success' | 'danger' | 'info'
    title: string
    description: string
  } | null>(null)

  const historyCounterRef = useRef<number>(100)

  // Hydrate PR-2026-0148 with the live supplier chosen on Supplier Comparison
  const hydratedRecords = useMemo(() => {
    return records.map((record) => {
      if (record.usesSharedSupplier && selection) {
        return {
          ...record,
          requestedQuantity: selection.quantity,
          selectedSupplierCode: selection.supplier.code,
          selectedSupplierName: selection.supplier.name,
          totalAmountInr: selection.supplier.totalPrice,
        }
      }
      return record
    })
  }, [records, selection])

  const activeRecord = useMemo(
    () =>
      hydratedRecords.find((record) => record.id === activeId) ??
      hydratedRecords[0],
    [hydratedRecords, activeId],
  )

  const overallStatus = deriveOverallApprovalStatus(activeRecord)
  const isFinanceApproved = activeRecord.financeStage.status === 'Approved'
  const isFinanceRejected = activeRecord.financeStage.status === 'Rejected'
  const isManagementUnlocked = isFinanceApproved

  const activeStageForModal: ApprovalStageState | null = pendingDecision
    ? pendingDecision.stageId === 'finance'
      ? activeRecord.financeStage
      : activeRecord.managementStage
    : null

  const openDecisionModal = (
    stageId: ApprovalStageId,
    action: 'approve' | 'reject',
  ) => {
    setPendingDecision({ stageId, action })
    setDecisionComment('')
    setCommentError('')
  }

  const closeDecisionModal = () => {
    setPendingDecision(null)
    setDecisionComment('')
    setCommentError('')
  }

  const handleConfirmDecision = () => {
    if (!pendingDecision || !activeStageForModal) return

    const trimmedComment = decisionComment.trim()
    if (pendingDecision.action === 'reject' && trimmedComment.length < 5) {
      setCommentError(
        'Please provide a brief reason for rejection (at least 5 characters).',
      )
      return
    }

    const decisionStatus =
      pendingDecision.action === 'approve' ? 'Approved' : 'Rejected'
    const timestamp = formatNowShort()
    const stageLabel = activeStageForModal.title
    const commentText =
      trimmedComment ||
      (decisionStatus === 'Approved'
        ? `Simulated ${stageLabel.toLowerCase()} granted in demo mode.`
        : 'Rejected during demo review.')

    historyCounterRef.current += 1
    const newEntryId = `hist-demo-${historyCounterRef.current}`

    setRecords((prev) =>
      prev.map((record) => {
        if (record.id !== activeRecord.id) return record

        const updatedStage: ApprovalStageState = {
          ...(pendingDecision.stageId === 'finance'
            ? record.financeStage
            : record.managementStage),
          status: decisionStatus,
          comment: commentText,
          decidedAt: timestamp,
        }

        const nextFinance =
          pendingDecision.stageId === 'finance'
            ? updatedStage
            : record.financeStage
        const nextManagement =
          pendingDecision.stageId === 'management'
            ? updatedStage
            : record.managementStage

        // Mark existing 'current' timeline entries as completed
        const settledHistory: ActivityTimelineItem[] = record.history.map(
          (item) =>
            item.status === 'current'
              ? { ...item, status: 'completed' as const }
              : item,
        )

        const decisionEntry: ActivityTimelineItem = {
          id: newEntryId,
          stage: `${stageLabel} — ${decisionStatus} (Demo)`,
          title:
            decisionStatus === 'Approved'
              ? `${stageLabel} simulated as approved`
              : `${stageLabel} simulated as rejected`,
          description: commentText,
          actor: activeStageForModal.approverName,
          timestamp,
          referenceId: record.requestId,
          status: decisionStatus === 'Approved' ? 'completed' : 'current',
        }

        const followUpEntries: ActivityTimelineItem[] = []
        if (
          pendingDecision.stageId === 'finance' &&
          decisionStatus === 'Approved'
        ) {
          followUpEntries.push({
            id: `${newEntryId}-next`,
            stage: 'Management Approval unlocked',
            title: 'Awaiting Stage 2 decision',
            description:
              'Demo workflow progressed to Management Approval following simulated Finance sign-off.',
            actor: record.managementStage.approverName,
            timestamp: 'Awaiting action',
            status: 'current',
          })
        } else if (
          pendingDecision.stageId === 'management' &&
          decisionStatus === 'Approved'
        ) {
          followUpEntries.push({
            id: `${newEntryId}-sap`,
            stage: 'Ready for SAP Transactions (Demo)',
            title: 'All approval stages cleared in demo',
            description:
              'Simulated approvals complete. Requisition can be previewed in SAP Transactions.',
            actor: 'System · Demo Workflow',
            timestamp: timestamp,
            status: 'completed',
          })
        }

        return {
          ...record,
          financeStage: nextFinance,
          managementStage: nextManagement,
          history: [...settledHistory, decisionEntry, ...followUpEntries],
        }
      }),
    )

    setToastInfo({
      variant: decisionStatus === 'Approved' ? 'success' : 'danger',
      title: `${stageLabel} marked as ${decisionStatus} (Demo)`,
      description:
        decisionStatus === 'Approved' && pendingDecision.stageId === 'finance'
          ? `Management Approval is now unlocked for ${activeRecord.requestId}. No actual approval has occurred.`
          : `Local UI state updated for ${activeRecord.requestId}. No actual ${stageLabel.toLowerCase()} has occurred.`,
    })

    closeDecisionModal()
  }

  const handleResetDemo = () => {
    setRecords(cloneInitialRequests())
    setToastInfo({
      variant: 'info',
      title: 'Demo workflow reset',
      description:
        'All mock approval requests have been restored to their initial states.',
    })
  }

  const renderStageCard = (
    stage: ApprovalStageState,
    stageNumber: 1 | 2,
    isLocked: boolean,
    lockedReason?: string,
  ) => {
    const canAct = stage.status === 'Pending' && !isLocked

    return (
      <Card
        padding="md"
        className={cn(
          'flex flex-col justify-between gap-4 transition-all',
          stage.status === 'Approved' && 'border-success-200 bg-success-50/20',
          stage.status === 'Rejected' && 'border-danger-200 bg-danger-50/20',
          canAct &&
            'border-navy-200 ring-1 ring-navy-100 shadow-[var(--shadow-card)]',
          isLocked && 'border-border bg-surface-subtle/70 opacity-90',
        )}
      >
        <div className="space-y-4">
          {/* Stage header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums',
                  stage.status === 'Approved'
                    ? 'border-success-200 bg-success-50 text-success-700'
                    : stage.status === 'Rejected'
                      ? 'border-danger-200 bg-danger-50 text-danger-700'
                      : isLocked
                        ? 'border-border bg-surface-muted text-ink-subtle'
                        : 'border-navy-200 bg-navy-50 text-navy-800',
                )}
              >
                {stage.status === 'Approved' ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                ) : stage.status === 'Rejected' ? (
                  <XCircle className="h-4 w-4" />
                ) : isLocked ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  stageNumber
                )}
              </div>

              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  Stage {stageNumber} of 2
                </p>
                <h3 className="text-base font-semibold text-ink-primary">
                  {stage.title}
                </h3>
                <p className="text-xs text-ink-muted">{stage.role}</p>
              </div>
            </div>

            <Badge
              variant={
                isLocked ? 'neutral' : STAGE_STATUS_VARIANT[stage.status]
              }
              size="sm"
              dot
            >
              {isLocked && stage.status === 'Pending'
                ? 'Pending (Locked)'
                : stage.status}
            </Badge>
          </div>

          {/* Approver metadata */}
          <div className="grid grid-cols-1 gap-2.5 rounded-[var(--radius-control)] border border-border-subtle bg-surface px-3.5 py-3 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-ink-subtle uppercase">
                Designated Approver
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-primary">
                {stage.approverName}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-ink-subtle uppercase">
                Scope / Authority
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {stage.costCenterOrScope}
              </p>
            </div>
          </div>

          {/* Locked notice */}
          {isLocked && lockedReason && (
            <div className="flex items-start gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2.5 text-xs text-ink-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              <span>{lockedReason}</span>
            </div>
          )}

          {/* Approver comment display */}
          {stage.comment && (
            <div
              className={cn(
                'space-y-1 rounded-[var(--radius-control)] border-l-2 bg-surface px-3.5 py-2.5',
                stage.status === 'Approved'
                  ? 'border-success-500'
                  : 'border-danger-500',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1 font-semibold text-ink-secondary">
                  <MessageSquare className="h-3 w-3" />
                  Approver Comment (Demo)
                </span>
                {stage.decidedAt && (
                  <span className="tabular-nums">{stage.decidedAt}</span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-ink-secondary">
                {stage.comment}
              </p>
            </div>
          )}
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-3.5">
          {canAct ? (
            <>
              <Button
                variant="danger"
                size="sm"
                leftIcon={<XCircle className="h-3.5 w-3.5" />}
                onClick={() => openDecisionModal(stage.id, 'reject')}
              >
                Reject
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() => openDecisionModal(stage.id, 'approve')}
              >
                Approve
              </Button>
            </>
          ) : stage.status === 'Pending' ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" />
              Waiting for Finance Approval
            </span>
          ) : (
            <span className="text-xs font-medium text-ink-muted">
              Decision recorded locally · {stage.decidedAt}
            </span>
          )}
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Governance & ERP"
        title="Approval Workflow"
        description="Two-stage procurement authorization covering Finance budget verification followed by Management sign-off."
        divider={false}
        badge={
          <Badge variant="warning" size="sm">
            Frontend Demo · Simulated
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleResetDemo}
            >
              Reset Demo
            </Button>
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/sap-transactions')}
            >
              SAP Transactions
            </Button>
          </>
        }
      />

      {/* Explicit Frontend Demonstration Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-warning-200 bg-warning-50/70 px-4 py-3 text-xs text-warning-800"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning-700" />
        <p className="leading-relaxed">
          <span className="font-semibold">Frontend Demonstration Only:</span>{' '}
          All approval actions run strictly in local React state using mock
          data. No actual Finance or Management approval has occurred and no
          backend or ERP record is modified.
        </p>
      </div>

      {/* Confirmation Toast */}
      {toastInfo && (
        <Toast
          variant={toastInfo.variant}
          title={toastInfo.title}
          description={toastInfo.description}
          onDismiss={() => setToastInfo(null)}
        />
      )}

      {/* Request Selector Queue */}
      <section aria-label="Approval requests queue" className="space-y-2.5">
        <p className="eyebrow-label">Select Approval Request</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {hydratedRecords.map((record) => {
            const isSelected = record.id === activeRecord.id
            const status = deriveOverallApprovalStatus(record)
            return (
              <button
                key={record.id}
                type="button"
                onClick={() => setActiveId(record.id)}
                className={cn(
                  'focus-ring flex flex-col gap-2 rounded-[var(--radius-card)] border p-4 text-left transition-all duration-150',
                  isSelected
                    ? 'border-navy-800 bg-navy-50/40 ring-1 ring-navy-800/15 shadow-[var(--shadow-card)]'
                    : 'border-border bg-surface hover:border-border-strong hover:shadow-[var(--shadow-xs)]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-navy-800">
                    {record.requestId}
                  </span>
                  <Badge
                    variant={OVERALL_STATUS_VARIANT[status]}
                    size="sm"
                    dot
                  >
                    {status === 'Pending Finance Approval'
                      ? 'Finance Pending'
                      : status === 'Pending Management Approval'
                        ? 'Mgmt Pending'
                        : status}
                  </Badge>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {record.productName}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {record.requestedQuantity} {record.unit} ·{' '}
                    {record.selectedSupplierCode} ·{' '}
                    <span className="tabular-nums font-medium text-ink-secondary">
                      {formatInr(record.totalAmountInr)}
                    </span>
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Active Request Summary Details */}
      <Card padding="md">
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-navy-50 px-2 py-0.5 font-mono text-xs font-semibold text-navy-800 ring-1 ring-inset ring-navy-100">
                {activeRecord.requestId}
              </span>
              <Badge
                variant={OVERALL_STATUS_VARIANT[overallStatus]}
                size="sm"
                dot
              >
                {overallStatus}
              </Badge>
              {activeRecord.usesSharedSupplier && selection && (
                <Badge variant="info" size="sm">
                  Synced from Supplier Comparison
                </Badge>
              )}
            </div>
            <h2 className="text-lg font-semibold text-ink-primary">
              {activeRecord.productName}
            </h2>
            <p className="text-xs text-ink-muted">
              {activeRecord.category} · {activeRecord.department} ·{' '}
              {activeRecord.plantLocation}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span className="text-[11px] font-medium text-ink-muted">
              Total Purchase Amount
            </span>
            <span className="tabular-nums text-2xl font-bold tracking-tight text-navy-900">
              {formatInr(activeRecord.totalAmountInr)}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
              <Package className="h-3.5 w-3.5 text-ink-subtle" />
              Requested Quantity
            </div>
            <p className="mt-1 tabular-nums text-sm font-semibold text-ink-primary">
              {activeRecord.requestedQuantity} {activeRecord.unit}
            </p>
          </div>

          <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/60 p-3">
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Scale className="h-3.5 w-3.5 text-ink-subtle" />
                Selected Supplier
              </span>
              {activeRecord.usesSharedSupplier && (
                <button
                  type="button"
                  onClick={() => navigate('/supplier-comparison')}
                  className="text-[10px] font-semibold text-accent-600 hover:underline"
                >
                  Change
                </button>
              )}
            </div>
            <p className="mt-1 truncate text-sm font-semibold text-ink-primary">
              {activeRecord.selectedSupplierCode} ·{' '}
              <span className="font-normal text-ink-secondary">
                {activeRecord.selectedSupplierName}
              </span>
            </p>
          </div>

          <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
              <Building2 className="h-3.5 w-3.5 text-ink-subtle" />
              Department
            </div>
            <p className="mt-1 text-sm font-semibold text-ink-primary">
              {activeRecord.department}
            </p>
          </div>

          <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/60 p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-ink-subtle" />
              Request Date
            </div>
            <p className="mt-1 tabular-nums text-sm font-semibold text-ink-primary">
              {activeRecord.requestDate}
            </p>
          </div>
        </div>
      </Card>

      {/* Main Two-Column Workflow + History */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Two-Stage Approval Cards */}
        <section
          aria-label="Approval stages"
          className="space-y-4 xl:col-span-7"
        >
          <div className="flex items-center justify-between">
            <h2 className="eyebrow-label">Sequential Approval Stages</h2>
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-navy-700" />
              Stage 1 → Stage 2
            </div>
          </div>

          {/* Stage 1: Finance Approval */}
          {renderStageCard(activeRecord.financeStage, 1, false)}

          {/* Stage 2: Management Approval (locked until Finance is Approved) */}
          {renderStageCard(
            activeRecord.managementStage,
            2,
            !isManagementUnlocked,
            isFinanceRejected
              ? 'Blocked because Finance Approval was rejected in Stage 1.'
              : 'Management Approval remains pending and locked until Finance Approval is approved.',
          )}
        </section>

        {/* Approval History Timeline */}
        <section
          aria-label="Approval history timeline"
          className="xl:col-span-5"
        >
          <Card padding="md" className="h-full">
            <CardHeader border>
              <CardTitle>Approval History</CardTitle>
              <CardDescription>
                Chronological simulated audit trail for{' '}
                {activeRecord.requestId}.
              </CardDescription>
            </CardHeader>

            <ActivityTimeline items={activeRecord.history} />
          </Card>
        </section>
      </div>

      {/* Confirmation Dialog Modal */}
      <Modal
        isOpen={Boolean(pendingDecision && activeStageForModal)}
        onClose={closeDecisionModal}
        size="md"
        title={
          pendingDecision?.action === 'approve'
            ? `Confirm ${activeStageForModal?.title ?? 'Approval'}`
            : `Confirm Rejection — ${activeStageForModal?.title ?? 'Stage'}`
        }
        description={`${activeRecord.requestId} · ${activeRecord.productName}`}
        footer={
          <>
            <Button variant="secondary" onClick={closeDecisionModal}>
              Cancel
            </Button>
            <Button
              variant={
                pendingDecision?.action === 'approve' ? 'primary' : 'danger'
              }
              leftIcon={
                pendingDecision?.action === 'approve' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )
              }
              onClick={handleConfirmDecision}
            >
              {pendingDecision?.action === 'approve'
                ? 'Confirm Approval (Demo)'
                : 'Confirm Rejection (Demo)'}
            </Button>
          </>
        }
      >
        {pendingDecision && activeStageForModal && (
          <div className="space-y-4">
            <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle p-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="text-ink-muted">Selected Supplier</span>
                  <p className="font-semibold text-ink-primary">
                    {activeRecord.selectedSupplierCode}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Total Amount</span>
                  <p className="tabular-nums font-semibold text-ink-primary">
                    {formatInr(activeRecord.totalAmountInr)}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Quantity</span>
                  <p className="tabular-nums font-medium text-ink-primary">
                    {activeRecord.requestedQuantity} {activeRecord.unit}
                  </p>
                </div>
                <div>
                  <span className="text-ink-muted">Approver Role</span>
                  <p className="font-medium text-ink-primary">
                    {activeStageForModal.approverName}
                  </p>
                </div>
              </div>
            </div>

            <Textarea
              label={
                pendingDecision.action === 'reject'
                  ? 'Rejection Reason'
                  : 'Approver Comment (optional)'
              }
              required={pendingDecision.action === 'reject'}
              placeholder={
                pendingDecision.action === 'reject'
                  ? 'State the policy, budget, or vendor issue requiring revision...'
                  : 'Add an optional budget verification or authorization note...'
              }
              rows={3}
              value={decisionComment}
              onChange={(event) => {
                setDecisionComment(event.target.value)
                if (commentError) setCommentError('')
              }}
              error={commentError}
            />

            <p className="rounded-[var(--radius-control)] border border-warning-200 bg-warning-50 px-3 py-2 text-[11px] leading-relaxed text-warning-800">
              This action is a <span className="font-semibold">frontend demonstration</span>{' '}
              updating local state only. No actual Finance or Management
              approval is executed.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
