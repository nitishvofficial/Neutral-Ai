import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  GitPullRequest,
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
  MonthlyActivityChart,
  PageHeader,
  Select,
  StatCard,
  StatusDistributionChart,
  Table,
  type TableColumn,
} from '../components/common'
import {
  DASHBOARD_KPIS,
  MONTHLY_PROCUREMENT_ACTIVITY,
  PROCUREMENT_ACTIVITY_TIMELINE,
  RECENT_PROCUREMENT_REQUESTS,
  REQUEST_STATUS_DISTRIBUTION,
  STATUS_BADGE_VARIANT,
} from '../data'
import type {
  ProcurementRequestRow,
  ProcurementStatus,
  SelectOption,
} from '../types'

const KPI_ICON_MAP = {
  'total-requests': <ClipboardList className="h-5 w-5" />,
  'pending-requests': <Clock className="h-5 w-5" />,
  'pending-approvals': <GitPullRequest className="h-5 w-5" />,
  'completed-purchases': <CheckCircle2 className="h-5 w-5" />,
} as const

const STATUS_FILTER_OPTIONS: ReadonlyArray<
  SelectOption<'all' | ProcurementStatus>
> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Pending Review', value: 'Pending Review' },
  { label: 'In Sourcing', value: 'In Sourcing' },
  { label: 'Pending Approval', value: 'Pending Approval' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Rejected', value: 'Rejected' },
]

interface QuickActionItem {
  id: string
  title: string
  description: string
  to: string
  icon: typeof FilePlus2
  accentClass: string
}

const QUICK_ACTIONS: ReadonlyArray<QuickActionItem> = [
  {
    id: 'create-request',
    title: 'Create Procurement Request',
    description: 'Submit a new purchase requisition for department review',
    to: '/procurement-requests',
    icon: FilePlus2,
    accentClass: 'bg-navy-50 text-navy-800 border-navy-100',
  },
  {
    id: 'check-inventory',
    title: 'Check Inventory',
    description: 'Verify stock levels and warehouse reorder thresholds',
    to: '/inventory-management',
    icon: Boxes,
    accentClass: 'bg-info-50 text-info-700 border-info-200',
  },
  {
    id: 'compare-suppliers',
    title: 'Compare Suppliers',
    description: 'Evaluate vendor pricing, lead times, and risk ratings',
    to: '/supplier-comparison',
    icon: Scale,
    accentClass: 'bg-success-50 text-success-700 border-success-200',
  },
]

const REQUEST_COLUMNS: ReadonlyArray<TableColumn<ProcurementRequestRow>> = [
  {
    key: 'id',
    header: 'Request ID',
    cellClassName: 'whitespace-nowrap',
    render: (row) => (
      <span className="font-mono text-xs font-semibold text-navy-800">
        {row.id}
      </span>
    ),
  },
  {
    key: 'product',
    header: 'Product',
    render: (row) => (
      <div className="min-w-[190px]">
        <p className="font-medium text-ink-primary leading-snug">
          {row.product}
        </p>
        <p className="text-xs text-ink-muted">{row.category}</p>
      </div>
    ),
  },
  {
    key: 'department',
    header: 'Department',
    cellClassName: 'whitespace-nowrap text-ink-secondary',
    accessor: 'department',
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
    key: 'requestDate',
    header: 'Request Date',
    cellClassName: 'whitespace-nowrap text-ink-muted tabular-nums',
    accessor: 'requestDate',
  },
  {
    key: 'status',
    header: 'Status',
    cellClassName: 'whitespace-nowrap',
    render: (row) => (
      <Badge variant={STATUS_BADGE_VARIANT[row.status]} size="sm" dot>
        {row.status}
      </Badge>
    ),
  },
]

export function DashboardPage() {
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState<'all' | ProcurementStatus>(
    'all',
  )

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return RECENT_PROCUREMENT_REQUESTS
    return RECENT_PROCUREMENT_REQUESTS.filter(
      (row) => row.status === statusFilter,
    )
  }, [statusFilter])

  return (
    <div className="space-y-6">
      {/* Page heading & primary CTA */}
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Monitor enterprise procurement requests, approval queues, and sourcing velocity across departments."
        divider={false}
        badge={
          <Badge variant="neutral" size="sm">
            <Calendar className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
            Q4 2026 · Dec
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/supplier-comparison')}
            >
              Compare Suppliers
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

      {/* Top KPI summary cards */}
      <section aria-label="Procurement summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {DASHBOARD_KPIS.map((kpi) => (
            <StatCard
              key={kpi.id}
              title={kpi.title}
              value={kpi.value}
              variant={kpi.variant}
              changeLabel={kpi.changeLabel}
              trend={kpi.trend}
              positiveIsGood={kpi.positiveIsGood}
              caption={kpi.caption}
              icon={
                KPI_ICON_MAP[kpi.id as keyof typeof KPI_ICON_MAP] ?? (
                  <ClipboardList className="h-5 w-5" />
                )
              }
            />
          ))}
        </div>
      </section>

      {/* D. Quick Actions */}
      <section aria-label="Quick actions" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="eyebrow-label">Quick Actions</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => navigate(action.to)}
                className="focus-ring group flex items-center gap-3.5 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left shadow-[var(--shadow-card)] transition-all duration-150 hover:border-navy-200 hover:bg-navy-50/30 hover:shadow-[var(--shadow-elevated)]"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border ${action.accentClass}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-primary group-hover:text-navy-900">
                    {action.title}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {action.description}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-navy-800"
                  aria-hidden="true"
                />
              </button>
            )
          })}
        </div>
      </section>

      {/* C. Request Analytics */}
      <section
        aria-label="Request analytics"
        className="grid grid-cols-1 gap-5 xl:grid-cols-12"
      >
        <Card padding="md" className="xl:col-span-7">
          <CardHeader
            className="mb-4"
            actions={
              <Badge variant="navy" size="sm">
                Last 6 months
              </Badge>
            }
          >
            <CardTitle>Monthly Procurement Activity</CardTitle>
            <CardDescription>
              Volume of submitted, approved, and completed requisitions by month.
            </CardDescription>
          </CardHeader>
          <MonthlyActivityChart data={MONTHLY_PROCUREMENT_ACTIVITY} />
        </Card>

        <Card padding="md" className="xl:col-span-5">
          <CardHeader className="mb-5">
            <CardTitle>Request Status Distribution</CardTitle>
            <CardDescription>
              Current breakdown across active and closed procurement requests.
            </CardDescription>
          </CardHeader>
          <StatusDistributionChart
            data={REQUEST_STATUS_DISTRIBUTION}
            centerLabel="Requests"
          />
        </Card>
      </section>

      {/* A. Recent Procurement Requests & B. Procurement Activity */}
      <section
        aria-label="Recent requests and activity"
        className="grid grid-cols-1 gap-5 xl:grid-cols-12"
      >
        {/* A. Recent Procurement Requests */}
        <Card padding="none" className="flex flex-col overflow-hidden xl:col-span-8">
          <div className="flex flex-col gap-3 border-b border-border-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0 space-y-0.5">
              <CardTitle>Recent Procurement Requests</CardTitle>
              <CardDescription>
                Latest requisitions submitted across enterprise departments.
              </CardDescription>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Select
                aria-label="Filter requests by status"
                selectSize="sm"
                options={STATUS_FILTER_OPTIONS}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'all' | ProcurementStatus,
                  )
                }
                containerClassName="w-40"
              />
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/procurement-requests')}
              >
                View all
              </Button>
            </div>
          </div>

          <Table
            columns={REQUEST_COLUMNS}
            data={filteredRequests}
            getRowKey={(row) => row.id}
            caption="Recent procurement requests"
            onRowClick={() => navigate('/procurement-requests')}
            emptyTitle="No requests match this status"
            emptyDescription="Try selecting another status filter to view more procurement requests."
            className="rounded-none border-0 shadow-none"
          />
        </Card>

        {/* B. Procurement Activity Timeline */}
        <Card padding="md" className="xl:col-span-4">
          <CardHeader
            border
            actions={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/audit-logs')}
              >
                Audit logs
              </Button>
            }
          >
            <CardTitle>Procurement Activity</CardTitle>
            <CardDescription>
              End-to-end lifecycle for request PR-2026-0142.
            </CardDescription>
          </CardHeader>

          <ActivityTimeline items={PROCUREMENT_ACTIVITY_TIMELINE} />
        </Card>
      </section>
    </div>
  )
}
