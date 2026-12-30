import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  FileText,
  Info,
  Package,
  RefreshCw,
  Scale,
  Search,
  Warehouse,
  X,
  XCircle,
} from 'lucide-react'
import {
  ActivityTimeline,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Table,
  Toast,
  type TableColumn,
} from '../components/common'
import { cn } from '../components/common/cn'
import {
  formatInr,
  SAP_STATUS_BADGE_VARIANT,
  SAP_STATUS_FILTER_OPTIONS,
  SAP_TRANSACTIONS,
} from '../data'
import { useSupplierSelection } from '../hooks'
import type { SapTransaction, SapTransactionStatus } from '../types'

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

export function SapTransactionsPage() {
  const navigate = useNavigate()
  const { selection } = useSupplierSelection()

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<
    'all' | SapTransactionStatus
  >('all')
  const [selectedTx, setSelectedTx] = useState<SapTransaction | null>(null)

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefreshed, setLastRefreshed] = useState('10:15:00 AM')
  const [refreshToastVisible, setRefreshToastVisible] = useState(false)
  const refreshTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!refreshToastVisible) return
    const timer = window.setTimeout(() => setRefreshToastVisible(false), 5000)
    return () => window.clearTimeout(timer)
  }, [refreshToastVisible])

  const handleRefresh = () => {
    if (isRefreshing) return
    setIsRefreshing(true)
    refreshTimerRef.current = window.setTimeout(() => {
      setIsRefreshing(false)
      setLastRefreshed(formatTimeNow())
      setRefreshToastVisible(true)
      refreshTimerRef.current = null
    }, 600)
  }

  // Hydrate PR-2026-0148 with the live supplier selected on Supplier Comparison
  const hydratedTransactions = useMemo(() => {
    return SAP_TRANSACTIONS.map((tx) => {
      if (tx.usesSharedSupplier && selection) {
        return {
          ...tx,
          quantity: selection.quantity,
          supplierCode: selection.supplier.code,
          supplierName: selection.supplier.name,
          totalAmountInr: selection.supplier.totalPrice,
        }
      }
      return tx
    })
  }, [selection])

  const summary = useMemo(() => {
    return hydratedTransactions.reduce(
      (acc, tx) => {
        acc.total += 1
        if (tx.status === 'Success') acc.success += 1
        if (tx.status === 'Pending') acc.pending += 1
        if (tx.status === 'Failed') acc.failed += 1
        return acc
      },
      { total: 0, success: 0, pending: 0, failed: 0 },
    )
  }, [hydratedTransactions])

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return hydratedTransactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false
      if (!query) return true

      return (
        tx.prNumber.toLowerCase().includes(query) ||
        tx.requestId.toLowerCase().includes(query) ||
        tx.materialName.toLowerCase().includes(query) ||
        tx.supplierCode.toLowerCase().includes(query) ||
        tx.supplierName.toLowerCase().includes(query) ||
        tx.plantName.toLowerCase().includes(query) ||
        tx.costCenter.toLowerCase().includes(query)
      )
    })
  }, [hydratedTransactions, searchQuery, statusFilter])

  const hasActiveFilters = Boolean(searchQuery.trim()) || statusFilter !== 'all'

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
  }

  const columns: ReadonlyArray<TableColumn<SapTransaction>> = [
    {
      key: 'prNumber',
      header: 'PR Number',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-800">
          {row.prNumber}
        </span>
      ),
    },
    {
      key: 'requestId',
      header: 'Request ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs text-ink-secondary">
          {row.requestId}
        </span>
      ),
    },
    {
      key: 'materialName',
      header: 'Material Name',
      render: (row) => (
        <div className="min-w-[190px] space-y-0.5">
          <p className="font-medium text-ink-primary">{row.materialName}</p>
          <p className="text-xs text-ink-muted">
            {row.plantCode} · {row.costCenter}
          </p>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (row) => (
        <span>
          <span className="font-medium text-ink-primary">{row.quantity}</span>{' '}
          <span className="text-xs text-ink-muted">{row.unit}</span>
        </span>
      ),
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="text-xs font-semibold text-ink-primary">
            {row.supplierCode}
          </p>
          <p className="truncate text-[11px] text-ink-muted">
            {row.supplierName}
          </p>
        </div>
      ),
    },
    {
      key: 'totalAmountInr',
      header: 'Total Amount',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums font-semibold text-ink-primary',
      render: (row) => formatInr(row.totalAmountInr),
    },
    {
      key: 'transactionDate',
      header: 'Transaction Date',
      cellClassName: 'whitespace-nowrap text-ink-muted tabular-nums',
      accessor: 'transactionDate',
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Badge variant={SAP_STATUS_BADGE_VARIANT[row.status]} size="sm" dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={(event) => {
            event.stopPropagation()
            setSelectedTx(row)
          }}
        >
          View
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Governance & ERP"
        title="SAP Transactions"
        description="Simulated ERP purchase requisition sync logs, posting statuses, and document references for frontend demonstration."
        divider={false}
        badge={
          <Badge variant="warning" size="sm">
            Mock SAP Integration · Demo
          </Badge>
        }
        actions={
          <>
            <Badge variant="neutral" size="sm" className="hidden sm:inline-flex">
              <Clock className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
              Checked {lastRefreshed}
            </Badge>
            <Button
              variant="secondary"
              size="md"
              leftIcon={
                <RefreshCw
                  className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                />
              }
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          </>
        }
      />

      {/* Mock SAP Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-info-200 bg-info-50/70 px-4 py-3 text-xs text-info-800"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-info-700" />
        <p className="leading-relaxed">
          <span className="font-semibold">Simulated Mock SAP View:</span> All
          purchase requisition numbers, sync states, and error codes shown below
          are illustrative frontend records. No live SAP system or backend ERP
          integration is connected.
        </p>
      </div>

      {/* Refresh toast */}
      {refreshToastVisible && (
        <Toast
          variant="info"
          title="Mock SAP transaction log refreshed"
          description={`Simulated ERP snapshot updated at ${lastRefreshed}. No live SAP connection is active.`}
          onDismiss={() => setRefreshToastVisible(false)}
        />
      )}

      {/* Transaction Summary Cards */}
      <section aria-label="SAP transaction summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Transactions"
            value={summary.total}
            variant="navy"
            caption="Simulated PR records"
            icon={<Database className="h-5 w-5" />}
          />
          <StatCard
            title="Successful Transactions"
            value={summary.success}
            variant="success"
            caption="Mock ERP postings confirmed"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
          <StatCard
            title="Pending Transactions"
            value={summary.pending}
            variant="warning"
            caption="Awaiting workflow release"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            title="Failed Transactions"
            value={summary.failed}
            variant="danger"
            caption="Simulated validation error"
            icon={<XCircle className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* Transactions Table */}
      <section aria-label="SAP transactions table">
        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="w-full sm:max-w-sm">
              <Input
                type="search"
                inputSize="sm"
                placeholder="Search PR #, Request ID, material, supplier..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                aria-label="Search SAP transactions"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter transactions by status"
                selectSize="sm"
                options={SAP_STATUS_FILTER_OPTIONS}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'all' | SapTransactionStatus,
                  )
                }
                containerClassName="w-40"
              />
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<X className="h-3.5 w-3.5" />}
                  onClick={handleResetFilters}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <Table
            columns={columns}
            data={filteredTransactions}
            getRowKey={(row) => row.id}
            isLoading={isRefreshing}
            loadingMessage="Refreshing simulated SAP logs..."
            caption="Mock SAP purchase requisition transactions"
            onRowClick={(row) => setSelectedTx(row)}
            className="rounded-none border-0 shadow-none"
            emptyState={
              <EmptyState
                bordered={false}
                compact
                title="No matching transactions"
                description="Try modifying your search query or clearing the status filter."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    Clear filters
                  </Button>
                }
              />
            }
          />

          <div className="flex items-center justify-between border-t border-border-subtle bg-surface-subtle/60 px-5 py-2.5 text-xs text-ink-muted">
            <span>
              Showing{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {filteredTransactions.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {hydratedTransactions.length}
              </span>{' '}
              transactions
            </span>
            <span className="hidden sm:inline">
              Click any row to inspect purchase requisition details
            </span>
          </div>
        </Card>
      </section>

      {/* Transaction Details Modal */}
      <Modal
        isOpen={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        size="lg"
        title={selectedTx?.prNumber}
        description={
          selectedTx
            ? `${selectedTx.requestId} · ${selectedTx.materialName}`
            : undefined
        }
        footer={
          selectedTx && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedTx(null)
                    navigate('/procurement-requests')
                  }}
                >
                  Procurement Requests
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Scale className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedTx(null)
                    navigate('/approval-workflow')
                  }}
                >
                  Approval Workflow
                </Button>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedTx(null)}
              >
                Close
              </Button>
            </div>
          )
        }
      >
        {selectedTx && (
          <div className="space-y-5">
            {/* Status header bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span>Sync Status:</span>
                <Badge
                  variant={SAP_STATUS_BADGE_VARIANT[selectedTx.status]}
                  size="sm"
                  dot
                >
                  {selectedTx.status}
                </Badge>
                <Badge variant="neutral" size="sm">
                  Mock SAP
                </Badge>
              </div>
              <span className="tabular-nums text-xs text-ink-muted">
                {selectedTx.transactionDate}
              </span>
            </div>

            {/* Simulated ERP response banner */}
            <div
              className={cn(
                'flex items-start gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-3 text-xs',
                selectedTx.status === 'Success'
                  ? 'border-success-200 bg-success-50 text-success-800'
                  : selectedTx.status === 'Failed'
                    ? 'border-danger-200 bg-danger-50 text-danger-800'
                    : 'border-warning-200 bg-warning-50 text-warning-800',
              )}
            >
              {selectedTx.status === 'Success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : selectedTx.status === 'Failed' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <p className="leading-relaxed">{selectedTx.erpMessage}</p>
            </div>

            {/* Purchase Requisition Information Grid */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Purchase Requisition Details
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Database className="h-3.5 w-3.5 text-ink-subtle" />
                    PR Number
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold text-navy-800">
                    {selectedTx.prNumber}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <FileText className="h-3.5 w-3.5 text-ink-subtle" />
                    Document Type
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink-primary">
                    {selectedTx.documentType}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Package className="h-3.5 w-3.5 text-ink-subtle" />
                    Quantity
                  </div>
                  <p className="mt-1 tabular-nums text-sm font-semibold text-ink-primary">
                    {selectedTx.quantity} {selectedTx.unit}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Building2 className="h-3.5 w-3.5 text-ink-subtle" />
                    Company / Cost Center
                  </div>
                  <p className="mt-1 font-mono text-sm font-medium text-ink-primary">
                    {selectedTx.companyCode} · {selectedTx.costCenter}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Warehouse className="h-3.5 w-3.5 text-ink-subtle" />
                    Plant / Storage Loc.
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink-primary">
                    {selectedTx.plantCode} · {selectedTx.storageLocation}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {selectedTx.plantName}
                  </p>
                </div>

                <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <Calendar className="h-3.5 w-3.5 text-ink-subtle" />
                    Total Amount
                  </div>
                  <p className="mt-1 tabular-nums text-base font-bold text-navy-900">
                    {formatInr(selectedTx.totalAmountInr)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/50 p-3 text-xs">
                  <span className="text-ink-muted">Supplier</span>
                  <p className="mt-0.5 font-semibold text-ink-primary">
                    {selectedTx.supplierCode} · {selectedTx.supplierName}
                  </p>
                </div>
                <div className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/50 p-3 text-xs">
                  <span className="text-ink-muted">
                    Purchasing Group / Material ID
                  </span>
                  <p className="mt-0.5 font-medium text-ink-primary">
                    {selectedTx.purchasingGroup} ·{' '}
                    <span className="font-mono text-navy-800">
                      {selectedTx.materialId}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Transaction Timeline */}
            <div className="space-y-3 border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Transaction Timeline
              </h3>
              <ActivityTimeline items={selectedTx.timeline} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
