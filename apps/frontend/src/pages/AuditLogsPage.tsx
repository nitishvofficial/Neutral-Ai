import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  Eye,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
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
import { useAuth } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendAuditEvent,
  SelectOption,
  StatusVariant,
} from '../types'

const ACTION_BADGE_MAP: Record<string, StatusVariant> = {
  REQUEST_CREATED: 'navy',
  AI_POLICY_QUERIED: 'info',
  QUOTES_COMPARED: 'info',
  FINANCE_APPROVED: 'success',
  MANAGEMENT_APPROVED: 'success',
  FINANCE_REJECTED: 'danger',
  MANAGEMENT_REJECTED: 'danger',
  ERP_PR_CREATED: 'success',
  ERP_PR_FAILED: 'danger',
}

function formatDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

export function AuditLogsPage() {
  const { user, token } = useAuth()

  const [events, setEvents] = useState<BackendAuditEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [actionFilter, setActionFilter] = useState('all')
  const [selectedEvent, setSelectedEvent] = useState<BackendAuditEvent | null>(
    null,
  )

  const fetchAuditEvents = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await procurementApi.listAuditEvents()
      setEvents(data)
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setEvents([])
      setError(
        apiErr.message ||
          'Unable to load audit trail. Requires finance, management, or admin role.',
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void fetchAuditEvents()
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, fetchAuditEvents])

  const actionOptions: ReadonlyArray<SelectOption> = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.action)))
    return [
      { label: 'All actions', value: 'all' },
      ...unique.map((a) => ({ label: a, value: a })),
    ]
  }, [events])

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return events.filter((evt) => {
      if (actionFilter !== 'all' && evt.action !== actionFilter) return false
      if (!query) return true
      return (
        evt.id.toLowerCase().includes(query) ||
        evt.actor_id.toLowerCase().includes(query) ||
        evt.action.toLowerCase().includes(query) ||
        evt.entity_id.toLowerCase().includes(query) ||
        JSON.stringify(evt.details).toLowerCase().includes(query)
      )
    })
  }, [events, searchQuery, actionFilter])

  const columns: ReadonlyArray<TableColumn<BackendAuditEvent>> = [
    {
      key: 'id',
      header: 'Event ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-800">
          {row.id.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'actor_id',
      header: 'Actor',
      cellClassName: 'whitespace-nowrap font-mono text-xs text-ink-secondary',
      render: (row) => row.actor_id.slice(0, 12),
    },
    {
      key: 'action',
      header: 'Action',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Badge
          variant={ACTION_BADGE_MAP[row.action] ?? 'neutral'}
          size="sm"
          dot
        >
          {row.action}
        </Badge>
      ),
    },
    {
      key: 'entity_id',
      header: 'Request / Entity Ref',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-xs text-navy-800">
          {row.entity_type}: {row.entity_id.slice(0, 14)}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Timestamp',
      cellClassName: 'whitespace-nowrap text-xs text-ink-muted tabular-nums',
      render: (row) => formatDateTime(row.created_at),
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
          onClick={(e) => {
            e.stopPropagation()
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
      <PageHeader
        eyebrow="Governance & ERP"
        title="Audit Trail"
        description="Immutable procurement, AI policy query, supplier comparison, approval, and ERP audit events from GET /api/v1/audit/events."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            Role: {user?.role ?? 'unknown'}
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
            onClick={() => void fetchAuditEvents()}
          >
            Refresh
          </Button>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Audit Events"
          value={events.length}
          variant="navy"
          caption="Returned by backend"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          title="Approval Events"
          value={
            events.filter((e) => e.action.includes('APPROVED') || e.action.includes('REJECTED')).length
          }
          variant="success"
          caption="Finance & Management"
          icon={<User className="h-5 w-5" />}
        />
        <StatCard
          title="AI & ERP Events"
          value={
            events.filter(
              (e) =>
                e.action.startsWith('AI_') ||
                e.action.startsWith('ERP_') ||
                e.action === 'QUOTES_COMPARED',
            ).length
          }
          variant="info"
          caption="Policy queries, quotes & SAP"
          icon={<Calendar className="h-5 w-5" />}
        />
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="w-full sm:max-w-sm">
            <Input
              type="search"
              inputSize="sm"
              placeholder="Search actor, action, entity ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <div className="flex items-center gap-2">
            <Select
              aria-label="Filter by action"
              selectSize="sm"
              options={actionOptions}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              containerClassName="w-48"
            />
            {(searchQuery || actionFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<X className="h-3.5 w-3.5" />}
                onClick={() => {
                  setSearchQuery('')
                  setActionFilter('all')
                }}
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
          isLoading={isLoading}
          loadingMessage="Fetching backend audit events..."
          onRowClick={(row) => setSelectedEvent(row)}
          className="rounded-none border-0 shadow-none"
          emptyState={
            <EmptyState
              bordered={false}
              compact
              title="No audit events available"
              description={
                error
                  ? 'Switch to Finance, Management, or Admin role in the header to view audit logs.'
                  : 'Events will appear here as requests, policy queries, approvals, and ERP postings occur.'
              }
            />
          }
        />
      </Card>

      <Modal
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        size="md"
        title={selectedEvent?.action}
        description={selectedEvent?.id}
        footer={
          <Button variant="primary" onClick={() => setSelectedEvent(null)}>
            Close
          </Button>
        }
      >
        {selectedEvent && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded border border-border-subtle p-2.5">
                <span className="text-ink-muted">Actor ID</span>
                <p className="mt-0.5 font-mono font-semibold text-ink-primary">
                  {selectedEvent.actor_id}
                </p>
              </div>
              <div className="rounded border border-border-subtle p-2.5">
                <span className="text-ink-muted">Timestamp</span>
                <p className="mt-0.5 tabular-nums text-ink-primary">
                  {formatDateTime(selectedEvent.created_at)}
                </p>
              </div>
            </div>
            <div className="rounded border border-border-subtle p-2.5">
              <span className="text-ink-muted">Entity Reference</span>
              <p className="mt-0.5 font-mono text-navy-800">
                {selectedEvent.entity_type} · {selectedEvent.entity_id}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-ink-muted">Event Details JSON</span>
              <pre className="overflow-x-auto rounded border border-border-subtle bg-surface-subtle p-3 font-mono text-[11px] text-ink-primary">
                {JSON.stringify(selectedEvent.details, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
