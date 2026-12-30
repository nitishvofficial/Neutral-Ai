import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Clock,
  FileText,
  Layers,
  MapPin,
  Package,
  RefreshCw,
  Scale,
  Search,
  TrendingDown,
  Warehouse,
  X,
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
  InventoryComparisonChart,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Table,
  Toast,
  type TableColumn,
} from '../components/common'
import {
  INVENTORY_ITEMS,
  INVENTORY_PLANT_OPTIONS,
  STOCK_STATUS_BADGE_VARIANT,
  STOCK_STATUS_FILTER_OPTIONS,
} from '../data'
import type { InventoryItem, StockStatus } from '../types'

function getCoveragePercent(item: InventoryItem): number {
  if (item.requestedQty <= 0) return 100
  return Math.min(100, Math.round((item.availableQty / item.requestedQty) * 100))
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
}

export function InventoryManagementPage() {
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [plantFilter, setPlantFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all')
  const [selectedMaterial, setSelectedMaterial] =
    useState<InventoryItem | null>(null)

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefreshed, setLastRefreshed] = useState('09:18:00 AM')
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

  // Computed summary metrics from demonstration dataset
  const summary = useMemo(() => {
    return INVENTORY_ITEMS.reduce(
      (acc, item) => {
        acc.totalMaterials += 1
        acc.totalAvailable += item.availableQty
        if (item.status === 'Low Stock') acc.lowStockItems += 1
        if (item.shortageQty > 0) {
          acc.shortageItems += 1
          acc.totalShortageUnits += item.shortageQty
        }
        return acc
      },
      {
        totalMaterials: 0,
        totalAvailable: 0,
        lowStockItems: 0,
        shortageItems: 0,
        totalShortageUnits: 0,
      },
    )
  }, [])

  // Featured demo scenario: Business Laptop (100 req, 20 avail, 80 shortage)
  const demoLaptop = useMemo(
    () => INVENTORY_ITEMS.find((item) => item.id === 'MAT-1001') ?? null,
    [],
  )

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return INVENTORY_ITEMS.filter((item) => {
      if (plantFilter !== 'all' && item.plant !== plantFilter) return false
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!query) return true

      return (
        item.id.toLowerCase().includes(query) ||
        item.materialName.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.plant.toLowerCase().includes(query) ||
        item.storageBin.toLowerCase().includes(query)
      )
    })
  }, [searchQuery, plantFilter, statusFilter])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    plantFilter !== 'all' ||
    statusFilter !== 'all'

  const handleResetFilters = () => {
    setSearchQuery('')
    setPlantFilter('all')
    setStatusFilter('all')
  }

  const columns: ReadonlyArray<TableColumn<InventoryItem>> = [
    {
      key: 'id',
      header: 'Material ID',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-800">
          {row.id}
        </span>
      ),
    },
    {
      key: 'materialName',
      header: 'Material Name',
      render: (row) => (
        <div className="min-w-[200px] space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink-primary">
              {row.materialName}
            </span>
            {row.id === 'MAT-1001' && (
              <span className="inline-flex items-center gap-1 rounded bg-danger-50 px-1.5 py-0.5 text-[10px] font-semibold text-danger-800 ring-1 ring-inset ring-danger-200">
                <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                Action needed
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            {row.category} · Bin {row.storageBin}
          </p>
        </div>
      ),
    },
    {
      key: 'plant',
      header: 'Plant',
      cellClassName: 'whitespace-nowrap text-ink-secondary',
      accessor: 'plant',
    },
    {
      key: 'availableQty',
      header: 'Available Quantity',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (row) => (
        <span
          className={
            row.availableQty === 0
              ? 'font-semibold text-danger-700'
              : row.shortageQty > 0
                ? 'font-semibold text-ink-primary'
                : 'font-semibold text-success-700'
          }
        >
          {row.availableQty}{' '}
          <span className="text-xs font-normal text-ink-muted">{row.unit}</span>
        </span>
      ),
    },
    {
      key: 'requestedQty',
      header: 'Requested Quantity',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (row) => (
        <span>
          <span className="font-medium text-ink-primary">
            {row.requestedQty}
          </span>{' '}
          <span className="text-xs text-ink-muted">{row.unit}</span>
        </span>
      ),
    },
    {
      key: 'shortageQty',
      header: 'Shortage Quantity',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums',
      render: (row) =>
        row.shortageQty > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-danger-200 bg-danger-50 px-2.5 py-0.5 text-xs font-semibold text-danger-800">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            {row.shortageQty} {row.unit}
          </span>
        ) : (
          <span className="text-xs text-ink-subtle">0 {row.unit}</span>
        ),
    },
    {
      key: 'status',
      header: 'Stock Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => {
        const coverage = getCoveragePercent(row)
        const barColor =
          row.status === 'Shortage'
            ? 'bg-danger-500'
            : row.status === 'Low Stock'
              ? 'bg-warning-500'
              : 'bg-success-500'

        return (
          <div className="flex min-w-[130px] flex-col gap-1.5">
            <Badge
              variant={STOCK_STATUS_BADGE_VARIANT[row.status]}
              size="sm"
              dot
              className="w-fit"
            >
              {row.status}
            </Badge>
            <div className="flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${coverage}%` }}
                />
              </div>
              <span className="tabular-nums text-[10px] font-medium text-ink-muted">
                {coverage}%
              </span>
            </div>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Inventory Management"
        description="Monitor warehouse availability, compare on-hand stock against requested quantities, and identify procurement shortages."
        divider={false}
        badge={
          <Badge variant="neutral" size="sm">
            <Clock className="h-3 w-3 text-ink-subtle" aria-hidden="true" />
            Updated {lastRefreshed}
          </Badge>
        }
        actions={
          <>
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
            <Button
              variant="primary"
              size="md"
              leftIcon={<Scale className="h-4 w-4" />}
              onClick={() => navigate('/supplier-comparison')}
            >
              Compare Suppliers
            </Button>
          </>
        }
      />

      {/* Local refresh feedback banner */}
      {refreshToastVisible && (
        <Toast
          variant="info"
          title="Inventory snapshot refreshed"
          description={`Simulated stock levels verified across all plants at ${lastRefreshed}. No live SAP connection active.`}
          onDismiss={() => setRefreshToastVisible(false)}
        />
      )}

      {/* Summary KPI Cards */}
      <section aria-label="Inventory summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Materials"
            value={summary.totalMaterials}
            variant="navy"
            caption="Across 5 plant locations"
            icon={<Layers className="h-5 w-5" />}
          />
          <StatCard
            title="Available Stock"
            value={summary.totalAvailable}
            variant="success"
            caption="On-hand units ready to allocate"
            icon={<Boxes className="h-5 w-5" />}
          />
          <StatCard
            title="Low Stock Items"
            value={summary.lowStockItems}
            variant="warning"
            changeLabel="Near reorder"
            trend="neutral"
            caption="Below safety stock threshold"
            icon={<AlertTriangle className="h-5 w-5" />}
          />
          <StatCard
            title="Stock Shortages"
            value={summary.shortageItems}
            variant="danger"
            changeLabel={`${summary.totalShortageUnits} units`}
            trend="down"
            positiveIsGood={true}
            caption="Require vendor sourcing"
            icon={<TrendingDown className="h-5 w-5" />}
          />
        </div>
      </section>

      {/* Featured Demo Scenario Shortage Banner */}
      {demoLaptop && (
        <section aria-label="Business Laptop shortage alert">
          <Card
            padding="md"
            className="border-danger-200 bg-gradient-to-r from-danger-50/80 via-warning-50/40 to-surface"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-danger-200 bg-surface text-danger-700 shadow-[var(--shadow-xs)]">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="danger" size="sm" dot>
                      Critical Shortage
                    </Badge>
                    <span className="font-mono text-xs font-semibold text-navy-800">
                      {demoLaptop.id}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-ink-primary">
                    {demoLaptop.materialName} — 80 Units Short of Requirement
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    {demoLaptop.plant} · Bin {demoLaptop.storageBin} · Only 20%
                    of open requisition PR-2026-0148 can be fulfilled from
                    existing stock.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center divide-x divide-border overflow-hidden rounded-[var(--radius-control)] border border-border bg-surface">
                  <div className="px-3.5 py-2 text-center">
                    <p className="text-[10px] font-medium tracking-wide text-ink-muted uppercase">
                      Requested
                    </p>
                    <p className="tabular-nums text-sm font-semibold text-ink-primary">
                      {demoLaptop.requestedQty}
                    </p>
                  </div>
                  <div className="px-3.5 py-2 text-center">
                    <p className="text-[10px] font-medium tracking-wide text-ink-muted uppercase">
                      Available
                    </p>
                    <p className="tabular-nums text-sm font-semibold text-success-700">
                      {demoLaptop.availableQty}
                    </p>
                  </div>
                  <div className="bg-danger-50 px-3.5 py-2 text-center">
                    <p className="text-[10px] font-semibold tracking-wide text-danger-800 uppercase">
                      Shortage
                    </p>
                    <p className="tabular-nums text-sm font-bold text-danger-800">
                      {demoLaptop.shortageQty}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedMaterial(demoLaptop)}
                >
                  View details
                </Button>
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* Visual Comparison Chart: Available vs Requested Stock */}
      <section aria-label="Available versus requested stock comparison">
        <Card padding="md">
          <CardHeader
            className="mb-4"
            actions={
              <Badge variant="navy" size="sm">
                Demo Snapshot
              </Badge>
            }
          >
            <CardTitle>Available vs. Requested Stock</CardTitle>
            <CardDescription>
              Visual comparison highlighting materials where on-hand warehouse
              stock falls short of requested quantities.
            </CardDescription>
          </CardHeader>
          <InventoryComparisonChart items={INVENTORY_ITEMS} />
        </Card>
      </section>

      {/* Inventory Table with Search & Filters */}
      <section aria-label="Material inventory list">
        <Card padding="none" className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="w-full lg:max-w-sm">
              <Input
                type="search"
                inputSize="sm"
                placeholder="Search ID, material, category, plant, or bin..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                aria-label="Search inventory materials"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                aria-label="Filter by plant"
                selectSize="sm"
                options={INVENTORY_PLANT_OPTIONS}
                value={plantFilter}
                onChange={(event) => setPlantFilter(event.target.value)}
                containerClassName="w-52"
              />
              <Select
                aria-label="Filter by stock status"
                selectSize="sm"
                options={STOCK_STATUS_FILTER_OPTIONS}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as 'all' | StockStatus)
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
            data={filteredItems}
            getRowKey={(row) => row.id}
            isLoading={isRefreshing}
            loadingMessage="Refreshing inventory balances..."
            caption="Enterprise material inventory table"
            onRowClick={(row) => setSelectedMaterial(row)}
            className="rounded-none border-0 shadow-none"
            emptyState={
              <EmptyState
                bordered={false}
                compact
                title="No matching materials found"
                description="Try adjusting your search query or clearing the plant and stock status filters."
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
                {filteredItems.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {INVENTORY_ITEMS.length}
              </span>{' '}
              materials
            </span>
            <span className="hidden sm:inline">
              Click any material row to inspect stock details and movements
            </span>
          </div>
        </Card>
      </section>

      {/* Material Details Modal */}
      <Modal
        isOpen={Boolean(selectedMaterial)}
        onClose={() => setSelectedMaterial(null)}
        size="lg"
        title={selectedMaterial?.materialName}
        description={
          selectedMaterial
            ? `${selectedMaterial.id} · ${selectedMaterial.category}`
            : undefined
        }
        footer={
          selectedMaterial && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<FileText className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedMaterial(null)
                    navigate('/procurement-requests')
                  }}
                >
                  View Requests
                </Button>
                {selectedMaterial.shortageQty > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Scale className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setSelectedMaterial(null)
                      navigate('/supplier-comparison')
                    }}
                  >
                    Compare Suppliers
                  </Button>
                )}
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedMaterial(null)}
              >
                Close
              </Button>
            </div>
          )
        }
      >
        {selectedMaterial && (
          <div className="space-y-5">
            {/* Status header bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span>Stock Status:</span>
                <Badge
                  variant={STOCK_STATUS_BADGE_VARIANT[selectedMaterial.status]}
                  size="sm"
                  dot
                >
                  {selectedMaterial.status}
                </Badge>
              </div>
              <span className="text-xs text-ink-muted">
                Last checked: {selectedMaterial.lastUpdated}
              </span>
            </div>

            {/* Available vs Requested vs Shortage */}
            <div className="space-y-3 rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                  <p className="text-[11px] text-ink-muted">Available</p>
                  <p className="mt-0.5 tabular-nums text-xl font-semibold text-success-700">
                    {selectedMaterial.availableQty}
                  </p>
                  <p className="text-[10px] text-ink-subtle">
                    {selectedMaterial.unit}
                  </p>
                </div>
                <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                  <p className="text-[11px] text-ink-muted">Requested</p>
                  <p className="mt-0.5 tabular-nums text-xl font-semibold text-ink-primary">
                    {selectedMaterial.requestedQty}
                  </p>
                  <p className="text-[10px] text-ink-subtle">
                    {selectedMaterial.unit}
                  </p>
                </div>
                <div
                  className={`rounded-[var(--radius-control)] border p-3 text-center ${
                    selectedMaterial.shortageQty > 0
                      ? 'border-danger-200 bg-danger-50'
                      : 'border-success-200 bg-success-50'
                  }`}
                >
                  <p
                    className={`text-[11px] font-medium ${
                      selectedMaterial.shortageQty > 0
                        ? 'text-danger-800'
                        : 'text-success-800'
                    }`}
                  >
                    Shortage
                  </p>
                  <p
                    className={`mt-0.5 tabular-nums text-xl font-bold ${
                      selectedMaterial.shortageQty > 0
                        ? 'text-danger-800'
                        : 'text-success-800'
                    }`}
                  >
                    {selectedMaterial.shortageQty}
                  </p>
                  <p
                    className={`text-[10px] ${
                      selectedMaterial.shortageQty > 0
                        ? 'text-danger-700'
                        : 'text-success-700'
                    }`}
                  >
                    {selectedMaterial.unit}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className={`h-full rounded-full transition-all ${
                      selectedMaterial.status === 'Shortage'
                        ? 'bg-danger-500'
                        : selectedMaterial.status === 'Low Stock'
                          ? 'bg-warning-500'
                          : 'bg-success-500'
                    }`}
                    style={{ width: `${getCoveragePercent(selectedMaterial)}%` }}
                  />
                </div>
                <p className="text-[11px] text-ink-muted">
                  <span className="font-semibold text-ink-primary tabular-nums">
                    {getCoveragePercent(selectedMaterial)}%
                  </span>{' '}
                  of requested stock covered by on-hand inventory
                  {selectedMaterial.shortageQty > 0 &&
                    ` · ${selectedMaterial.shortageQty} ${selectedMaterial.unit} must be sourced externally`}
                </p>
              </div>
            </div>

            {/* Metadata grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 text-ink-subtle" />
                  Plant
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-primary">
                  {selectedMaterial.plant}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Warehouse className="h-3.5 w-3.5 text-ink-subtle" />
                  Storage Bin
                </div>
                <p className="mt-1 font-mono text-sm font-semibold text-navy-800">
                  {selectedMaterial.storageBin}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Package className="h-3.5 w-3.5 text-ink-subtle" />
                  Reorder Threshold
                </div>
                <p className="mt-1 tabular-nums text-sm font-semibold text-ink-primary">
                  {selectedMaterial.reorderPoint} {selectedMaterial.unit}
                </p>
              </div>
            </div>

            {/* Specification */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Material Specification
              </h3>
              <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                {selectedMaterial.description}
              </p>
            </div>

            {/* Recent stock movements */}
            <div className="space-y-2.5 border-t border-border-subtle pt-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Recent Stock Movements
              </h3>
              <ul className="divide-y divide-border-subtle rounded-[var(--radius-control)] border border-border-subtle bg-surface">
                {selectedMaterial.recentMovements.map((movement) => (
                  <li
                    key={movement.id}
                    className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            movement.type === 'Inbound'
                              ? 'success'
                              : movement.type === 'Allocation'
                                ? 'navy'
                                : 'neutral'
                          }
                          size="sm"
                        >
                          {movement.type}
                        </Badge>
                        <span className="font-mono text-[11px] font-semibold text-navy-800">
                          {movement.reference}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">{movement.note}</p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="tabular-nums text-xs font-semibold text-ink-primary">
                        {movement.quantity}
                      </p>
                      <p className="text-[11px] text-ink-subtle tabular-nums">
                        {movement.date}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
