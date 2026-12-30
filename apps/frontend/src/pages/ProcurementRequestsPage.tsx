import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Boxes,
  Calendar,
  Eye,
  FilePlus2,
  Package,
  RefreshCw,
  Scale,
  Search,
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
  Table,
  Textarea,
  Toast,
  type TableColumn,
} from '../components/common'
import { useAuth, useDisclosure } from '../hooks'
import { procurementApi } from '../services'
import type {
  ApiErrorShape,
  BackendProcurementRequest,
  SelectOption,
  StatusVariant,
} from '../types'

interface CreateFormValues {
  item_name: string
  material_code: string
  quantity: string
  cost_center: string
  justification: string
}

type CreateFormErrors = Partial<Record<keyof CreateFormValues, string>>

const DEFAULT_FORM: CreateFormValues = {
  item_name: 'Business Laptop',
  material_code: 'MAT-LAPTOP-001',
  quantity: '100',
  cost_center: 'CC-ENG-01',
  justification: '',
}

const STATUS_BADGE_MAP: Record<string, StatusVariant> = {
  PENDING_APPROVAL: 'warning',
  FINANCE_APPROVED: 'info',
  MANAGEMENT_APPROVED: 'info',
  APPROVED: 'navy',
  PR_CREATED: 'success',
  REJECTED: 'danger',
  ERP_FAILED: 'danger',
}

const STATUS_FILTER_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Pending Approval', value: 'PENDING_APPROVAL' },
  { label: 'Finance Approved', value: 'FINANCE_APPROVED' },
  { label: 'Management Approved', value: 'MANAGEMENT_APPROVED' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'PR Created', value: 'PR_CREATED' },
  { label: 'Rejected', value: 'REJECTED' },
]

function formatStatus(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function validateForm(values: CreateFormValues): CreateFormErrors {
  const errors: CreateFormErrors = {}
  if (!values.item_name.trim()) {
    errors.item_name = 'Item name is required.'
  }
  if (!values.material_code.trim()) {
    errors.material_code = 'Material code is required (e.g. MAT-LAPTOP-001).'
  }
  const qty = Number(values.quantity)
  if (!values.quantity.trim() || Number.isNaN(qty) || !Number.isInteger(qty) || qty <= 0) {
    errors.quantity = 'Enter a whole number greater than 0.'
  }
  if (!values.justification.trim()) {
    errors.justification = 'Business justification is required.'
  }
  return errors
}

export function ProcurementRequestsPage() {
  const navigate = useNavigate()
  const { token } = useAuth()

  const [requests, setRequests] = useState<BackendProcurementRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const createModal = useDisclosure(false)
  const [formValues, setFormValues] = useState<CreateFormValues>(DEFAULT_FORM)
  const [formErrors, setFormErrors] = useState<CreateFormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [selectedRequest, setSelectedRequest] =
    useState<BackendProcurementRequest | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [createdBanner, setCreatedBanner] =
    useState<BackendProcurementRequest | null>(null)

  const fetchRequests = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const data = await procurementApi.listRequests()
      setRequests(data)
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setLoadError(apiErr.message || 'Failed to load procurement requests.')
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

  const handleInspectRequest = async (row: BackendProcurementRequest) => {
    setSelectedRequest(row)
    setDetailLoading(true)
    try {
      const fresh = await procurementApi.getRequest(row.id)
      setSelectedRequest(fresh)
    } catch {
      // Keep row data if detail refresh fails.
    } finally {
      setDetailLoading(false)
    }
  }

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false
      if (!query) return true
      return (
        req.id.toLowerCase().includes(query) ||
        req.item_name.toLowerCase().includes(query) ||
        req.material_code.toLowerCase().includes(query) ||
        (req.cost_center ?? '').toLowerCase().includes(query)
      )
    })
  }, [requests, searchQuery, statusFilter])

  const handleFieldChange = (field: keyof CreateFormValues, value: string) => {
    setFormValues((prev) => ({ ...prev, [field]: value }))
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (submitError) setSubmitError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errors = validateForm(formValues)
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    try {
      const created = await procurementApi.createRequest({
        item_name: formValues.item_name.trim(),
        material_code: formValues.material_code.trim(),
        quantity: Number.parseInt(formValues.quantity, 10),
        justification: formValues.justification.trim(),
        cost_center: formValues.cost_center.trim() || undefined,
      })
      setRequests((prev) => [created, ...prev])
      setCreatedBanner(created)
      createModal.close()
      setFormValues(DEFAULT_FORM)
      setFormErrors({})
    } catch (err) {
      const apiErr = err as ApiErrorShape
      setSubmitError(apiErr.message || 'Failed to submit procurement request.')
    } finally {
      setIsSubmitting(false)
    }
  }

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
      header: 'Item Name',
      render: (row) => (
        <div className="min-w-[180px] space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink-primary">
              {row.item_name}
            </span>
            {row.shortage_quantity > 0 && (
              <span className="inline-flex items-center rounded bg-warning-50 px-1.5 py-0.5 text-[10px] font-semibold text-warning-800 ring-1 ring-inset ring-warning-200">
                Shortage: {row.shortage_quantity}
              </span>
            )}
          </div>
          <p className="font-mono text-[11px] text-ink-muted">
            {row.material_code}
            {row.cost_center ? ` · ${row.cost_center}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'requested_quantity',
      header: 'Requested',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums font-medium text-ink-primary',
      accessor: 'requested_quantity',
    },
    {
      key: 'available_inventory',
      header: 'Available',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums text-success-700 font-medium',
      accessor: 'available_inventory',
    },
    {
      key: 'shortage_quantity',
      header: 'Shortage',
      align: 'right',
      cellClassName: 'whitespace-nowrap tabular-nums font-semibold text-warning-800',
      accessor: 'shortage_quantity',
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <Badge
          variant={STATUS_BADGE_MAP[row.status] ?? 'neutral'}
          size="sm"
          dot
        >
          {formatStatus(row.status)}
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
            void handleInspectRequest(row)
          }}
        >
          View
        </Button>
      ),
    },
  ]

  const hasFilters = Boolean(searchQuery.trim()) || statusFilter !== 'all'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Procurement Requests"
        description="Create purchase requisitions, verify warehouse stock & shortages via backend ERP lookup, and track approval status."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            {requests.length} requests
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
              onClick={() => void fetchRequests()}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<FilePlus2 className="h-4 w-4" />}
              onClick={() => {
                setFormValues(DEFAULT_FORM)
                setFormErrors({})
                setSubmitError(null)
                createModal.open()
              }}
            >
              Create Request
            </Button>
          </>
        }
      />

      {createdBanner && (
        <Toast
          variant="success"
          title={`Request ${createdBanner.id.slice(0, 8)} created`}
          description={`${createdBanner.item_name}: Requested ${createdBanner.requested_quantity}, Available ${createdBanner.available_inventory}, Shortage ${createdBanner.shortage_quantity}.`}
          onDismiss={() => setCreatedBanner(null)}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void handleInspectRequest(createdBanner)
                setCreatedBanner(null)
              }}
            >
              Inspect
            </Button>
          }
        />
      )}

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--radius-card)] border border-danger-200 bg-danger-50 px-4 py-3 text-xs text-danger-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />
          <span>{loadError}</span>
        </div>
      )}

      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="w-full sm:max-w-sm">
            <Input
              type="search"
              inputSize="sm"
              placeholder="Search ID, item name, material code..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              aria-label="Search procurement requests"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by status"
              selectSize="sm"
              options={STATUS_FILTER_OPTIONS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              containerClassName="w-48"
            />
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<X className="h-3.5 w-3.5" />}
                onClick={() => {
                  setSearchQuery('')
                  setStatusFilter('all')
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        <Table
          columns={columns}
          data={filteredRequests}
          getRowKey={(row) => row.id}
          isLoading={isLoading}
          loadingMessage="Loading procurement requests from backend..."
          onRowClick={(row) => void handleInspectRequest(row)}
          className="rounded-none border-0 shadow-none"
          emptyState={
            <EmptyState
              bordered={false}
              compact
              title="No procurement requests found"
              description="Submit a new procurement request (e.g. 100 Business Laptops with MAT-LAPTOP-001) to see live inventory shortage calculation."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<FilePlus2 className="h-4 w-4" />}
                  onClick={() => createModal.open()}
                >
                  Create Request
                </Button>
              }
            />
          }
        />
      </Card>

      {/* Create Request Modal */}
      <Modal
        isOpen={createModal.isOpen}
        onClose={createModal.close}
        size="lg"
        title="Create Procurement Request"
        description="Submits POST /api/v1/requests and checks warehouse inventory automatically."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={createModal.close}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="backend-create-request-form"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Submitting..."
              leftIcon={<FilePlus2 className="h-4 w-4" />}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <form
          id="backend-create-request-form"
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="space-y-4"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-[var(--radius-control)] border border-danger-200 bg-danger-50 px-3 py-2 text-xs text-danger-800"
            >
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Item Name"
              required
              placeholder="e.g. Business Laptop"
              value={formValues.item_name}
              onChange={(e) => handleFieldChange('item_name', e.target.value)}
              error={formErrors.item_name}
            />
            <Input
              label="Material Code"
              required
              placeholder="e.g. MAT-LAPTOP-001"
              helperText="Use MAT-LAPTOP-001 for the 20-in-stock demo scenario"
              value={formValues.material_code}
              onChange={(e) =>
                handleFieldChange('material_code', e.target.value)
              }
              error={formErrors.material_code}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Requested Quantity"
              type="number"
              min={1}
              step={1}
              required
              value={formValues.quantity}
              onChange={(e) => handleFieldChange('quantity', e.target.value)}
              error={formErrors.quantity}
            />
            <Input
              label="Cost Center"
              placeholder="e.g. CC-ENG-01"
              value={formValues.cost_center}
              onChange={(e) => handleFieldChange('cost_center', e.target.value)}
            />
          </div>

          <Textarea
            label="Business Justification"
            required
            rows={3}
            placeholder="Describe the business requirement (e.g. Q1 engineering onboarding cohort)..."
            value={formValues.justification}
            onChange={(e) => handleFieldChange('justification', e.target.value)}
            error={formErrors.justification}
          />
        </form>
      </Modal>

      {/* Request Details Modal */}
      <Modal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        size="lg"
        title={selectedRequest?.item_name}
        description={
          selectedRequest
            ? `ID: ${selectedRequest.id} · ${selectedRequest.material_code}`
            : undefined
        }
        footer={
          selectedRequest && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Boxes className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedRequest(null)
                    navigate('/inventory-management')
                  }}
                >
                  Inventory
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Scale className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedRequest(null)
                    navigate('/supplier-comparison')
                  }}
                >
                  Compare Suppliers
                </Button>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </Button>
            </div>
          )
        }
      >
        {selectedRequest && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span>Status:</span>
                <Badge
                  variant={
                    STATUS_BADGE_MAP[selectedRequest.status] ?? 'neutral'
                  }
                  size="sm"
                  dot
                >
                  {formatStatus(selectedRequest.status)}
                </Badge>
                {detailLoading && (
                  <span className="text-[11px] text-ink-subtle">
                    Syncing...
                  </span>
                )}
              </div>
              <span className="font-mono text-xs text-navy-800">
                {selectedRequest.id}
              </span>
            </div>

            {/* Requested vs Available vs Shortage */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                <p className="text-[11px] text-ink-muted">Requested</p>
                <p className="mt-0.5 tabular-nums text-xl font-semibold text-ink-primary">
                  {selectedRequest.requested_quantity}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                <p className="text-[11px] text-ink-muted">Available</p>
                <p className="mt-0.5 tabular-nums text-xl font-semibold text-success-700">
                  {selectedRequest.available_inventory}
                </p>
              </div>
              <div
                className={`rounded-[var(--radius-control)] border p-3 text-center ${
                  selectedRequest.shortage_quantity > 0
                    ? 'border-warning-200 bg-warning-50'
                    : 'border-success-200 bg-success-50'
                }`}
              >
                <p className="text-[11px] font-medium text-warning-800">
                  Shortage
                </p>
                <p className="mt-0.5 tabular-nums text-xl font-bold text-warning-800">
                  {selectedRequest.shortage_quantity}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <Package className="h-3.5 w-3.5" />
                  Material Code
                </div>
                <p className="mt-1 font-mono text-xs font-semibold text-navy-800">
                  {selectedRequest.material_code}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <User className="h-3.5 w-3.5" />
                  Cost Center
                </div>
                <p className="mt-1 text-xs font-semibold text-ink-primary">
                  {selectedRequest.cost_center || '—'}
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Created At
                </div>
                <p className="mt-1 tabular-nums text-xs font-medium text-ink-primary">
                  {formatDate(selectedRequest.created_at)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Business Justification
              </h3>
              <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                {selectedRequest.justification || 'No justification provided.'}
              </p>
            </div>

            {selectedRequest.erp_transaction_id && (
              <div className="rounded-[var(--radius-control)] border border-success-200 bg-success-50 px-3.5 py-2.5 text-xs text-success-800">
                Simulated SAP Transaction ID:{' '}
                <span className="font-mono font-bold">
                  {selectedRequest.erp_transaction_id}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
