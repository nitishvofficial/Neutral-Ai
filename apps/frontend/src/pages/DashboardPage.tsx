import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  GitPullRequest,
  RefreshCw,
  Scale,
} from 'lucide-react'
import {
  ActivityTimeline,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  StatCard,
  Table,
  type TableColumn,
} from '../components/common'
import { useAuth } from '../hooks'
import { procurementApi } from '../services'
import type {
  ActivityTimelineItem,
  ApiErrorShape,
  BackendAuditEvent,
  BackendProcurementRequest,
  StatusVariant,
} from '../types'

const BACKEND_STATUS_VARIANT: Record<string, StatusVariant> = {
  PENDING_APPROVAL: 'warning',
  FINANCE_APPROVED: 'info',
  MANAGEMENT_APPROVED: 'info',
  APPROVED: 'navy',
  PR_CREATED: 'success',
  REJECTED: 'danger',
  ERP_FAILED: 'danger',
}

function formatBackendStatus(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDateShort(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTimeShort(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { user, token } = useAuth()

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])
  const [auditEvents, setAuditEvents] = useState<BackendAuditEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const reqList = await procurementApi.listRequests()
      setRequests(reqList)

      if (
        user &&
        (user.role === 'finance' ||
          user.role === 'management' ||
          user.role === 'admin')
      ) {
        try {
          const events = await procurementApi.listAuditEvents()
          setAuditEvents(events)
        } catch {
          setAuditEvents([])
        }
      } else {
        setAuditEvents([])
      }
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setError(apiErr.message || 'Failed to load procurement overview.')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadDashboard()
      }
    })
    return () => {
      cancelled = true
    }
  }, [token, loadDashboard])

  const metrics = useMemo(() => {
    return requests.reduce(
      (acc, req) => {
        acc.total += 1
        if (
          req.status === 'PENDING_APPROVAL' ||
          req.status === 'FINANCE_APPROVED' ||
          req.status === 'MANAGEMENT_APPROVED'
        ) {
          acc.pendingApprovals += 1
        }
        if (req.status === 'APPROVED' || req.status === 'PR_CREATED') {
          acc.completed += 1
        }
        if (req.shortage_quantity > 0) {
          acc.totalShortage += req.shortage_quantity
        }
        return acc
      },
      { total: 0, pendingApprovals: 0, completed: 0, totalShortage: 0 },
    )
  }, [requests])

  const timelineItems: ActivityTimelineItem[] = useMemo(() => {
    if (auditEvents.length > 0) {
      return auditEvents.slice(0, 6).map((evt, idx) => ({
        id: evt.id,
        stage: formatBackendStatus(evt.action),
        title: evt.action,
        description: `${evt.entity_type} · ${JSON.stringify(evt.details)}`,
        actor: evt.actor_id.slice(0, 8),
        timestamp: formatDateTimeShort(evt.created_at),
        referenceId: evt.entity_id.slice(0, 14),
        status: idx === 0 ? 'current' : 'completed',
      }))
    }

    return requests.slice(0, 5).map((req, idx) => ({
      id: req.id,
      stage: formatBackendStatus(req.status),
      title: req.item_name,
      description: `Requested ${req.requested_quantity} · Available ${req.available_inventory} · Shortage ${req.shortage_quantity}`,
      actor: req.material_code,
      timestamp: formatDateTimeShort(req.created_at),
      referenceId: req.id.slice(0, 8),
      status: idx === 0 ? 'current' : 'completed',
    }))
  }, [auditEvents, requests])

  const columns: ReadonlyArray<TableColumn<BackendProcurementRequest>> = [
    {
      key: 'id',
      header: 'Request ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-800">
          {row.id.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'item_name',
      header: 'Item',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="font-medium text-ink-primary">{row.item_name}</p>
          <p className="font-mono text-[11px] text-ink-muted">
            {row.material_code}
          </p>
        </div>
      ),
    },
    {
      key: 'requested_quantity',
      header: 'Requested',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      accessor: 'requested_quantity',
    },
    {
      key: 'shortage_quantity',
      header: 'Shortage',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (row) => (
        <span
          className={
            row.shortage_quantity > 0
              ? 'font-semibold text-warning-800'
              : 'text-ink-muted'
          }
        >
          {row.shortage_quantity}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      cellClassName: 'whitespace-nowrap text-xs text-ink-muted tabular-nums',
      render: (row) => formatDateShort(row.created_at),
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Badge
          variant={BACKEND_STATUS_VARIANT[row.status] ?? 'neutral'}
          size="sm"
          dot
        >
          {formatBackendStatus(row.status)}
        </Badge>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Live enterprise procurement overview connected to the FastAPI procurement backend."
        divider={false}
        badge={
          <Badge variant={error ? 'danger' : 'navy'} size="sm" dot>
            {user ? `Signed in: ${user.role}` : 'Session required'}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              leftIcon={
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                />
              }
              onClick={() => void loadDashboard()}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<FilePlus2 className="h-4 w-4" />}
              onClick={() => navigate('/procurement-requests')}
            >
              New Request
            </Button>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load live dashboard data</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <section aria-label="Procurement summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Requests"
            value={metrics.total}
            variant="navy"
            caption="Visible to current role"
            icon={<ClipboardList className="h-5 w-5" />}
          />
          <StatCard
            title="Pending Approvals"
            value={metrics.pendingApprovals}
            variant="warning"
            caption="Awaiting Finance or Management"
            icon={<GitPullRequest className="h-5 w-5" />}
          />
          <StatCard
            title="Total Shortage Units"
            value={metrics.totalShortage}
            variant="info"
            caption="Across active requests"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            title="Approved / PR Created"
            value={metrics.completed}
            variant="success"
            caption="Cleared for ERP issuance"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* Quick Module Navigation */}
      <section aria-label="Quick actions" className="space-y-3">
        <h2 className="eyebrow-label">Quick Navigation</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={() => navigate('/procurement-requests')}
            className="focus-ring group flex items-center gap-3.5 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all hover:border-navy-200 hover:bg-navy-50/30"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-navy-100 bg-navy-50 text-navy-800">
              <FilePlus2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">
                Create Procurement Request
              </p>
              <p className="truncate text-xs text-ink-muted">
                Submit item &amp; automatic inventory check
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle group-hover:translate-x-0.5 group-hover:text-navy-800" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/inventory-management')}
            className="focus-ring group flex items-center gap-3.5 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all hover:border-navy-200 hover:bg-navy-50/30"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-info-200 bg-info-50 text-info-700">
              <Boxes className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">
                Check Inventory
              </p>
              <p className="truncate text-xs text-ink-muted">
                Verify stock &amp; shortage quantities
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle group-hover:translate-x-0.5 group-hover:text-navy-800" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/supplier-comparison')}
            className="focus-ring group flex items-center gap-3.5 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all hover:border-navy-200 hover:bg-navy-50/30"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-success-200 bg-success-50 text-success-700">
              <Scale className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">
                Compare Suppliers
              </p>
              <p className="truncate text-xs text-ink-muted">
                Review quotations &amp; select vendor
              </p>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle group-hover:translate-x-0.5 group-hover:text-navy-800" />
          </button>
        </div>
      </section>

      {/* Recent Requests & Activity */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card
          padding="none"
          className="flex flex-col overflow-hidden xl:col-span-8"
        >
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <CardTitle>Recent Procurement Requests</CardTitle>
              <CardDescription>
                Live records returned by GET /api/v1/requests.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigate('/procurement-requests')}
            >
              View all
            </Button>
          </div>

          <Table
            columns={columns}
            data={requests.slice(0, 8)}
            getRowKey={(row) => row.id}
            isLoading={isLoading}
            loadingMessage="Fetching procurement requests..."
            onRowClick={() => navigate('/procurement-requests')}
            className="rounded-none border-0 shadow-none"
            emptyState={
              <EmptyState
                bordered={false}
                compact
                title="No procurement requests yet"
                description="Create your first procurement request (e.g., 100 Business Laptops) to begin the workflow."
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate('/procurement-requests')}
                  >
                    Create Request
                  </Button>
                }
              />
            }
          />
        </Card>

        <Card padding="md" className="xl:col-span-4">
          <CardHeader
            border
            actions={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/audit-logs')}
              >
                Audit trail
              </Button>
            }
          >
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              {auditEvents.length > 0
                ? 'Latest backend audit events.'
                : 'Latest request activity (switch to Finance/Management/Admin for full audit trail).'}
            </CardDescription>
          </CardHeader>

          {timelineItems.length > 0 ? (
            <ActivityTimeline items={timelineItems} />
          ) : (
            <EmptyState
              bordered={false}
              compact
              title="No recent activity"
              description="Submit a request or run a policy query to record events."
            />
          )}
        </Card>
      </section>
    </div>
  )
}
