import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  FileText,
  Globe,
  Layers,
  Search,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react'
import {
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
  type TableColumn,
} from '../components/common'
import {
  AUDIT_ACTION_BADGE_VARIANT,
  AUDIT_ACTION_FILTER_OPTIONS,
  AUDIT_DATE_FILTER_OPTIONS,
  AUDIT_LOG_EVENTS,
  AUDIT_STATUS_BADGE_VARIANT,
  AUDIT_STATUS_FILTER_OPTIONS,
} from '../data'
import type {
  AuditActionCategory,
  AuditEventStatus,
  AuditLogEvent,
} from '../types'

export function AuditLogsPage() {
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionCategory>(
    'all',
  )
  const [statusFilter, setStatusFilter] = useState<'all' | AuditEventStatus>(
    'all',
  )
  const [selectedEvent, setSelectedEvent] = useState<AuditLogEvent | null>(null)

  const summary = useMemo(() => {
    return AUDIT_LOG_EVENTS.reduce(
      (acc, evt) => {
        acc.total += 1
        if (evt.status === 'Success') acc.success += 1
        if (evt.status === 'Warning') acc.warning += 1
        if (evt.status === 'Failed') acc.failed += 1
        return acc
      },
      { total: 0, success: 0, warning: 0, failed: 0 },
    )
  }, [])

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return AUDIT_LOG_EVENTS.filter((evt) => {
      if (dateFilter !== 'all' && evt.date !== dateFilter) return false
      if (actionFilter !== 'all' && evt.action !== actionFilter) return false
      if (statusFilter !== 'all' && evt.status !== statusFilter) return false
      if (!query) return true

      return (
        evt.id.toLowerCase().includes(query) ||
        evt.user.toLowerCase().includes(query) ||
        evt.action.toLowerCase().includes(query) ||
        evt.actionSummary.toLowerCase().includes(query) ||
        evt.relatedRequest.toLowerCase().includes(query) ||
        evt.department.toLowerCase().includes(query)
      )
    })
  }, [searchQuery, dateFilter, actionFilter, statusFilter])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    dateFilter !== 'all' ||
    actionFilter !== 'all' ||
    statusFilter !== 'all'

  const handleResetFilters = () => {
    setSearchQuery('')
    setDateFilter('all')
    setActionFilter('all')
    setStatusFilter('all')
  }

  const columns: ReadonlyArray<TableColumn<AuditLogEvent>> = [
    {
      key: 'id',
      header: 'Event ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-800">
          {row.id}
        </span>
      ),
    },
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <div className="min-w-[155px]">
          <p className="text-sm font-medium text-ink-primary">{row.user}</p>
          <p className="text-[11px] text-ink-muted">{row.userRole}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => (
        <div className="min-w-[230px] space-y-1">
          <Badge variant={AUDIT_ACTION_BADGE_VARIANT[row.action]} size="sm">
            {row.action}
          </Badge>
          <p className="text-xs text-ink-secondary line-clamp-1">
            {row.actionSummary}
          </p>
        </div>
      ),
    },
    {
      key: 'relatedRequest',
      header: 'Related Request',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs font-medium text-navy-800">
          {row.relatedRequest}
        </span>
      ),
    },
    {
      key: 'dateTimeDisplay',
      header: 'Date & Time',
      cellClassName: 'whitespace-nowrap text-xs text-ink-muted tabular-nums',
      accessor: 'dateTimeDisplay',
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Badge variant={AUDIT_STATUS_BADGE_VARIANT[row.status]} size="sm" dot>
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'view',
      header: 'Details',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={(event) => {
            event.stopPropagation()
            setSelectedEvent(row)
          }}
        >
          Inspect
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Governance & ERP"
        title="Audit Logs"
        description="Chronological enterprise compliance trail recording requisitions, inventory checks, approvals, and simulated SAP sync events."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            Demo Compliance Trail
          </Badge>
        }
      />

      {/* Summary Cards */}
      <section aria-label="Audit summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Events"
            value={summary.total}
            variant="navy"
            caption="Recorded demo events"
            icon={<ShieldCheck className="h-5 w-5" />}
          />
          <StatCard
            title="Successful Events"
            value={summary.success}
            variant="success"
            caption="Completed without warnings"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
          <StatCard
            title="Policy / Stock Warnings"
            value={summary.warning}
            variant="warning"
            caption="Shortage alerts triggered"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatCard
            title="Failed Events"
            value={summary.failed}
            variant="danger"
            caption="Simulated SAP validation error"
            icon={<XCircle className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* Audit Table & Filter Toolbar */}
      <section aria-label="Audit history table">
        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="w-full xl:max-w-sm">
              <Input
                type="search"
                inputSize="sm"
                placeholder="Search event ID, user, action, or PR ID..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                aria-label="Search audit events"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by date"
                selectSize="sm"
                options={AUDIT_DATE_FILTER_OPTIONS}
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                containerClassName="w-36"
              />
              <Select
                aria-label="Filter by action"
                selectSize="sm"
                options={AUDIT_ACTION_FILTER_OPTIONS}
                value={actionFilter}
                onChange={(event) =>
                  setActionFilter(
                    event.target.value as 'all' | AuditActionCategory,
                  )
                }
                containerClassName="w-44"
              />
              <Select
                aria-label="Filter by status"
                selectSize="sm"
                options={AUDIT_STATUS_FILTER_OPTIONS}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'all' | AuditEventStatus,
                  )
                }
                containerClassName="w-36"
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
            data={filteredEvents}
            getRowKey={(row) => row.id}
            caption="Enterprise audit log history"
            onRowClick={(row) => setSelectedEvent(row)}
            className="rounded-none border-0 shadow-none"
            emptyState={
              <EmptyState
                bordered={false}
                compact
                title="No matching audit events"
                description="Try adjusting your search term or clearing the date, action, and status filters."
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
                {filteredEvents.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {AUDIT_LOG_EVENTS.length}
              </span>{' '}
              audit events
            </span>
            <span className="hidden sm:inline">
              Click any event row to inspect full compliance metadata
            </span>
          </div>
        </Card>
      </section>

      {/* Detailed Event View Modal */}
      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        size="lg"
        title={selectedEvent ? `${selectedEvent.id} — ${selectedEvent.action}` : undefined}
        description={selectedEvent?.actionSummary}
        footer={
          selectedEvent && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<FileText className="h-3.5 w-3.5" />}
                onClick={() => {
                  setSelectedEvent(null)
                  navigate('/procurement-requests')
                }}
              >
                Open Procurement Requests
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedEvent(null)}
              >
                Close
              </Button>
            </div>
          )
        }
      >
        {selectedEvent && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={AUDIT_ACTION_BADGE_VARIANT[selectedEvent.action]}
                  size="sm"
                >
                  {selectedEvent.action}
                </Badge>
                <Badge
                  variant={AUDIT_STATUS_BADGE_VARIANT[selectedEvent.status]}
                  size="sm"
                  dot
                >
                  {selectedEvent.status}
                </Badge>
              </div>
              <span className="font-mono text-xs font-semibold text-navy-800">
                {selectedEvent.relatedRequest}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <User className="h-3.5 w-3.5 text-ink-subtle" />
                  Actor
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-primary">
                  {selectedEvent.user}
                </p>
                <p className="text-xs text-ink-muted">
                  {selectedEvent.userRole}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Building2 className="h-3.5 w-3.5 text-ink-subtle" />
                  Department
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-primary">
                  {selectedEvent.department}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Calendar className="h-3.5 w-3.5 text-ink-subtle" />
                  Timestamp
                </div>
                <p className="mt-1 tabular-nums text-sm font-medium text-ink-primary">
                  {selectedEvent.dateTimeDisplay}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Globe className="h-3.5 w-3.5 text-ink-subtle" />
                  Source Module &amp; IP
                </div>
                <p className="mt-1 text-sm font-medium text-ink-primary">
                  {selectedEvent.sourceModule}
                </p>
                <p className="font-mono text-[11px] text-ink-muted">
                  {selectedEvent.ipAddress}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Event Details
              </h3>
              <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-3.5 text-xs leading-relaxed text-ink-secondary">
                {selectedEvent.details}
              </p>
            </div>

            {selectedEvent.metadata.length > 0 && (
              <div className="space-y-2 border-t border-border-subtle pt-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  <Layers className="h-3.5 w-3.5 text-ink-subtle" />
                  Captured Event Context
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedEvent.metadata.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle/60 px-3 py-2 text-xs"
                    >
                      <span className="text-ink-muted">{item.label}</span>
                      <span className="font-medium text-ink-primary">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
