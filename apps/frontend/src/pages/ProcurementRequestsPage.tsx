import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Building2,
  Calendar,
  Eye,
  FilePlus2,
  MapPin,
  Package,
  Scale,
  Search,
  User,
  X,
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
  Table,
  Textarea,
  Toast,
  type TableColumn,
} from '../components/common'
import {
  DEPARTMENT_OPTIONS,
  generateNextRequestId,
  INITIAL_PROCUREMENT_REQUESTS,
  PLANT_LOCATION_OPTIONS,
  REQUEST_STATUS_FILTER_OPTIONS,
  STATUS_BADGE_VARIANT,
} from '../data'
import { useDisclosure } from '../hooks'
import type {
  CreateProcurementRequestErrors,
  CreateProcurementRequestValues,
  ProcurementRequest,
  ProcurementStatus,
  SelectOption,
} from '../types'

const EMPTY_FORM_VALUES: CreateProcurementRequestValues = {
  materialName: '',
  materialDescription: '',
  quantity: '',
  department: '',
  plantLocation: '',
  businessJustification: '',
}

const DEPARTMENT_FILTER_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'All departments', value: 'all' },
  ...DEPARTMENT_OPTIONS,
]

function formatTodayDate(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatCurrentTimestamp(): string {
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

function validateForm(
  values: CreateProcurementRequestValues,
): CreateProcurementRequestErrors {
  const errors: CreateProcurementRequestErrors = {}

  if (!values.materialName.trim()) {
    errors.materialName = 'Material or product name is required.'
  } else if (values.materialName.trim().length < 3) {
    errors.materialName = 'Enter at least 3 characters for the material name.'
  }

  if (!values.materialDescription.trim()) {
    errors.materialDescription = 'Material description is required.'
  } else if (values.materialDescription.trim().length < 10) {
    errors.materialDescription =
      'Provide a brief specification (at least 10 characters).'
  }

  const parsedQty = Number(values.quantity)
  if (!values.quantity.trim()) {
    errors.quantity = 'Requested quantity is required.'
  } else if (
    Number.isNaN(parsedQty) ||
    !Number.isInteger(parsedQty) ||
    parsedQty < 1
  ) {
    errors.quantity = 'Enter a whole number greater than or equal to 1.'
  } else if (parsedQty > 100000) {
    errors.quantity = 'Quantity cannot exceed 100,000 units per request.'
  }

  if (!values.department) {
    errors.department = 'Select the requesting department.'
  }

  if (!values.plantLocation) {
    errors.plantLocation = 'Select the target plant or location.'
  }

  if (!values.businessJustification.trim()) {
    errors.businessJustification = 'Business justification is required.'
  } else if (values.businessJustification.trim().length < 15) {
    errors.businessJustification =
      'Explain the business need in at least 15 characters.'
  }

  return errors
}

export function ProcurementRequestsPage() {
  const navigate = useNavigate()

  const [requests, setRequests] = useState<ProcurementRequest[]>(() => [
    ...INITIAL_PROCUREMENT_REQUESTS,
  ])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ProcurementStatus>(
    'all',
  )
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')

  const createModal = useDisclosure(false)
  const [selectedRequest, setSelectedRequest] =
    useState<ProcurementRequest | null>(null)

  const [formValues, setFormValues] =
    useState<CreateProcurementRequestValues>(EMPTY_FORM_VALUES)
  const [formErrors, setFormErrors] = useState<CreateProcurementRequestErrors>(
    {},
  )

  const [createdBanner, setCreatedBanner] = useState<ProcurementRequest | null>(
    null,
  )

  // Auto-dismiss success banner after 8 seconds
  useEffect(() => {
    if (!createdBanner) return
    const timer = window.setTimeout(() => setCreatedBanner(null), 8000)
    return () => window.clearTimeout(timer)
  }, [createdBanner])

  // Featured demo scenario request (Business Laptop: 100 req, 20 avail, 80 shortage)
  const demoRequest = useMemo(
    () => requests.find((item) => item.id === 'PR-2026-0148') ?? null,
    [requests],
  )

  // Live summary counts reflecting local state
  const statusCounts = useMemo(() => {
    return requests.reduce(
      (acc, req) => {
        acc.total += 1
        if (req.status === 'Pending Review') acc.pendingReview += 1
        if (req.status === 'In Sourcing') acc.inSourcing += 1
        if (req.status === 'Pending Approval') acc.pendingApproval += 1
        if (req.status === 'Completed') acc.completed += 1
        return acc
      },
      {
        total: 0,
        pendingReview: 0,
        inSourcing: 0,
        pendingApproval: 0,
        completed: 0,
      },
    )
  }, [requests])

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return requests.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false
      if (departmentFilter !== 'all' && req.department !== departmentFilter) {
        return false
      }
      if (!query) return true

      return (
        req.id.toLowerCase().includes(query) ||
        req.materialName.toLowerCase().includes(query) ||
        req.category.toLowerCase().includes(query) ||
        req.department.toLowerCase().includes(query) ||
        req.plantLocation.toLowerCase().includes(query)
      )
    })
  }, [requests, searchQuery, statusFilter, departmentFilter])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'all' ||
    departmentFilter !== 'all'

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('all')
    setDepartmentFilter('all')
  }

  const handleFieldChange = (
    field: keyof CreateProcurementRequestValues,
    value: string,
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }))
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  const handleOpenCreateModal = () => {
    setFormValues(EMPTY_FORM_VALUES)
    setFormErrors({})
    createModal.open()
  }

  const handleSubmitCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const validationErrors = validateForm(formValues)
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors)
      return
    }

    const quantity = Number.parseInt(formValues.quantity, 10)
    const newId = generateNextRequestId(requests)
    const timestamp = formatCurrentTimestamp()

    const newRequest: ProcurementRequest = {
      id: newId,
      materialName: formValues.materialName.trim(),
      materialDescription: formValues.materialDescription.trim(),
      category: 'General Procurement',
      quantity,
      unit: 'units',
      department: formValues.department,
      plantLocation: formValues.plantLocation,
      requestDate: formatTodayDate(),
      requestedBy: 'Alex Morgan',
      businessJustification: formValues.businessJustification.trim(),
      status: 'Pending Review',
      timeline: [
        {
          id: `${newId}-1`,
          stage: 'Request submitted',
          title: `Requisition submitted for ${quantity} units`,
          description: `${formValues.department} submitted ${formValues.materialName.trim()} for ${formValues.plantLocation}.`,
          actor: `Alex Morgan · ${formValues.department}`,
          timestamp,
          referenceId: newId,
          status: 'completed',
        },
        {
          id: `${newId}-2`,
          stage: 'Inventory checked',
          title: 'Inventory verification queued',
          description:
            'System check will compare requested quantity against warehouse stock.',
          actor: 'System · Inventory Check',
          timestamp: 'In progress',
          status: 'current',
        },
        {
          id: `${newId}-3`,
          stage: 'Supplier selected',
          title: 'Pending sourcing evaluation',
          description: 'Vendor comparison begins after stock verification.',
          actor: 'Procurement Team',
          timestamp: 'Pending',
          status: 'upcoming',
        },
      ],
    }

    setRequests((prev) => [newRequest, ...prev])
    handleResetFilters()
    setFormValues(EMPTY_FORM_VALUES)
    setFormErrors({})
    createModal.close()
    setCreatedBanner(newRequest)
  }

  const columns: ReadonlyArray<TableColumn<ProcurementRequest>> = [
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
      key: 'materialName',
      header: 'Material Name',
      render: (row) => (
        <div className="min-w-[200px] space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink-primary">
              {row.materialName}
            </span>
            {row.inventory && row.inventory.shortage > 0 && (
              <span className="inline-flex items-center gap-1 rounded bg-warning-50 px-1.5 py-0.5 text-[10px] font-semibold text-warning-800 ring-1 ring-inset ring-warning-200">
                Shortage: {row.inventory.shortage}
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted">{row.category}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      cellClassName: 'whitespace-nowrap',
      render: (row) => (
        <div>
          <p className="text-sm text-ink-secondary">{row.department}</p>
          <p className="text-[11px] text-ink-subtle">{row.plantLocation}</p>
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
          <span className="font-semibold text-ink-primary">{row.quantity}</span>{' '}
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
            setSelectedRequest(row)
          }}
        >
          View
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page header */}
      <PageHeader
        eyebrow="Sourcing & Procurement"
        title="Procurement Requests"
        description="Create, search, and review purchase requisitions, inventory availability checks, and approval timelines."
        divider={false}
        badge={
          <Badge variant="navy" size="sm">
            {statusCounts.total} total
          </Badge>
        }
        actions={
          <Button
            variant="primary"
            size="md"
            leftIcon={<FilePlus2 className="h-4 w-4" />}
            onClick={handleOpenCreateModal}
          >
            Create Request
          </Button>
        }
      />

      {/* Local submission success notification */}
      {createdBanner && (
        <Toast
          variant="success"
          title={`Procurement request ${createdBanner.id} submitted`}
          description={`${createdBanner.materialName} (${createdBanner.quantity} ${createdBanner.unit}) for ${createdBanner.department} has been added with status "Pending Review".`}
          onDismiss={() => setCreatedBanner(null)}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedRequest(createdBanner)
                setCreatedBanner(null)
              }}
            >
              View details
            </Button>
          }
        />
      )}

      {/* Compact live status metrics */}
      <section aria-label="Request status summary">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-card px-4 py-3.5">
            <p className="text-xs font-medium text-ink-muted">Pending Review</p>
            <p className="mt-1 tabular-nums text-2xl font-semibold text-warning-700">
              {statusCounts.pendingReview}
            </p>
          </div>
          <div className="surface-card px-4 py-3.5">
            <p className="text-xs font-medium text-ink-muted">In Sourcing</p>
            <p className="mt-1 tabular-nums text-2xl font-semibold text-info-700">
              {statusCounts.inSourcing}
            </p>
          </div>
          <div className="surface-card px-4 py-3.5">
            <p className="text-xs font-medium text-ink-muted">
              Pending Approval
            </p>
            <p className="mt-1 tabular-nums text-2xl font-semibold text-navy-800">
              {statusCounts.pendingApproval}
            </p>
          </div>
          <div className="surface-card px-4 py-3.5">
            <p className="text-xs font-medium text-ink-muted">Completed</p>
            <p className="mt-1 tabular-nums text-2xl font-semibold text-success-700">
              {statusCounts.completed}
            </p>
          </div>
        </div>
      </section>

      {/* Highlighted Demo Scenario Callout */}
      {demoRequest && demoRequest.inventory && (
        <section aria-label="Featured inventory shortage scenario">
          <Card
            padding="md"
            className="border-navy-200 bg-gradient-to-r from-navy-50/70 via-surface to-surface"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-warning-200 bg-warning-50 text-warning-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="eyebrow-label text-navy-700">
                      Active Demo Scenario
                    </span>
                    <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-navy-800 ring-1 ring-border">
                      {demoRequest.id}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-ink-primary">
                    {demoRequest.materialName} — Inventory Shortage Detected
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {demoRequest.department} · {demoRequest.plantLocation} ·
                    Requires vendor sourcing for net shortfall.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-5">
                <div className="flex items-center divide-x divide-border rounded-[var(--radius-control)] border border-border bg-surface">
                  <div className="px-3.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-ink-muted uppercase tracking-wide">
                      Requested
                    </p>
                    <p className="tabular-nums text-sm font-semibold text-ink-primary">
                      {demoRequest.inventory.requested}
                    </p>
                  </div>
                  <div className="px-3.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-ink-muted uppercase tracking-wide">
                      Available
                    </p>
                    <p className="tabular-nums text-sm font-semibold text-success-700">
                      {demoRequest.inventory.available}
                    </p>
                  </div>
                  <div className="bg-warning-50/70 px-3.5 py-2 text-center">
                    <p className="text-[10px] font-medium text-warning-800 uppercase tracking-wide">
                      Shortage
                    </p>
                    <p className="tabular-nums text-sm font-bold text-warning-800">
                      {demoRequest.inventory.shortage}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedRequest(demoRequest)}
                >
                  Inspect
                </Button>
              </div>
            </div>
          </Card>
        </section>
      )}

      {/* SECTION 1: REQUEST LIST */}
      <section aria-label="Procurement requests list">
        <Card padding="none" className="overflow-hidden">
          {/* Search & filter toolbar */}
          <div className="flex flex-col gap-3 border-b border-border-subtle px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="w-full lg:max-w-sm">
              <Input
                type="search"
                inputSize="sm"
                placeholder="Search ID, material, department, or location..."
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
                options={REQUEST_STATUS_FILTER_OPTIONS}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as 'all' | ProcurementStatus,
                  )
                }
                containerClassName="w-40"
              />
              <Select
                aria-label="Filter by department"
                selectSize="sm"
                options={DEPARTMENT_FILTER_OPTIONS}
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                containerClassName="w-44"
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
            data={filteredRequests}
            getRowKey={(row) => row.id}
            caption="Procurement requests table"
            onRowClick={(row) => setSelectedRequest(row)}
            className="rounded-none border-0 shadow-none"
            emptyState={
              <EmptyState
                bordered={false}
                compact
                title="No matching procurement requests"
                description="Adjust your search term or clear active filters to view all requisitions."
                action={
                  hasActiveFilters ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleResetFilters}
                    >
                      Clear filters
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<FilePlus2 className="h-4 w-4" />}
                      onClick={handleOpenCreateModal}
                    >
                      Create Request
                    </Button>
                  )
                }
              />
            }
          />

          {/* Table footer count */}
          <div className="flex items-center justify-between border-t border-border-subtle bg-surface-subtle/60 px-5 py-2.5 text-xs text-ink-muted">
            <span>
              Showing{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {filteredRequests.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-ink-primary tabular-nums">
                {requests.length}
              </span>{' '}
              requests
            </span>
            <span className="hidden sm:inline">
              Click any row to view full details and timeline
            </span>
          </div>
        </Card>
      </section>

      {/* SECTION 2: CREATE REQUEST MODAL */}
      <Modal
        isOpen={createModal.isOpen}
        onClose={createModal.close}
        size="lg"
        title="Create Procurement Request"
        description="Submit a new purchase requisition for inventory check, sourcing evaluation, and approval routing."
        footer={
          <>
            <Button variant="secondary" onClick={createModal.close}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-procurement-request-form"
              variant="primary"
              leftIcon={<FilePlus2 className="h-4 w-4" />}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <form
          id="create-procurement-request-form"
          onSubmit={handleSubmitCreate}
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Material / Product Name"
              placeholder="e.g. Business Laptop"
              required
              value={formValues.materialName}
              onChange={(event) =>
                handleFieldChange('materialName', event.target.value)
              }
              error={formErrors.materialName}
              containerClassName="sm:col-span-2"
            />
            <Input
              label="Requested Quantity"
              type="number"
              min={1}
              step={1}
              placeholder="e.g. 100"
              required
              value={formValues.quantity}
              onChange={(event) =>
                handleFieldChange('quantity', event.target.value)
              }
              error={formErrors.quantity}
            />
          </div>

          <Textarea
            label="Material Description"
            placeholder="Include technical specifications, model standards, warranty, or compliance requirements..."
            rows={3}
            required
            value={formValues.materialDescription}
            onChange={(event) =>
              handleFieldChange('materialDescription', event.target.value)
            }
            error={formErrors.materialDescription}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Department"
              placeholder="Select department"
              required
              options={DEPARTMENT_OPTIONS}
              value={formValues.department}
              onChange={(event) =>
                handleFieldChange('department', event.target.value)
              }
              error={formErrors.department}
            />
            <Select
              label="Plant / Location"
              placeholder="Select plant or location"
              required
              options={PLANT_LOCATION_OPTIONS}
              value={formValues.plantLocation}
              onChange={(event) =>
                handleFieldChange('plantLocation', event.target.value)
              }
              error={formErrors.plantLocation}
            />
          </div>

          <Textarea
            label="Business Justification"
            placeholder="Describe the operational need, project impact, and target fulfillment timeline..."
            rows={3}
            required
            value={formValues.businessJustification}
            onChange={(event) =>
              handleFieldChange('businessJustification', event.target.value)
            }
            error={formErrors.businessJustification}
          />

          <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-3 py-2 text-xs text-ink-muted">
            Submissions are stored locally for this demo with initial status{' '}
            <span className="font-semibold text-ink-primary">
              Pending Review
            </span>{' '}
            and added to the top of the request list.
          </p>
        </form>
      </Modal>

      {/* SECTION 3: REQUEST DETAILS MODAL */}
      <Modal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        size="lg"
        title={selectedRequest?.materialName}
        description={
          selectedRequest
            ? `${selectedRequest.id} · ${selectedRequest.category}`
            : undefined
        }
        footer={
          selectedRequest && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Boxes className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setSelectedRequest(null)
                    navigate('/inventory-management')
                  }}
                >
                  Check Inventory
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
          <div className="space-y-6">
            {/* Status & key metadata grid */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border-subtle bg-surface-subtle px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span>Current status:</span>
                <Badge
                  variant={STATUS_BADGE_VARIANT[selectedRequest.status]}
                  size="sm"
                  dot
                >
                  {selectedRequest.status}
                </Badge>
              </div>
              <span className="font-mono text-xs font-semibold text-navy-800">
                {selectedRequest.id}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Package className="h-3.5 w-3.5 text-ink-subtle" />
                  Requested Quantity
                </div>
                <p className="mt-1 tabular-nums text-base font-semibold text-ink-primary">
                  {selectedRequest.quantity} {selectedRequest.unit}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Building2 className="h-3.5 w-3.5 text-ink-subtle" />
                  Department
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-primary">
                  {selectedRequest.department}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 text-ink-subtle" />
                  Plant / Location
                </div>
                <p className="mt-1 text-sm font-semibold text-ink-primary">
                  {selectedRequest.plantLocation}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <Calendar className="h-3.5 w-3.5 text-ink-subtle" />
                  Request Date
                </div>
                <p className="mt-1 tabular-nums text-sm font-medium text-ink-primary">
                  {selectedRequest.requestDate}
                </p>
              </div>

              <div className="rounded-[var(--radius-control)] border border-border-subtle p-3 sm:col-span-1 lg:col-span-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <User className="h-3.5 w-3.5 text-ink-subtle" />
                  Requested By
                </div>
                <p className="mt-1 text-sm font-medium text-ink-primary">
                  {selectedRequest.requestedBy}
                </p>
              </div>
            </div>

            {/* Inventory Verification Breakdown */}
            {selectedRequest.inventory && (
              <div className="space-y-3 rounded-[var(--radius-card)] border border-border bg-surface-subtle/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-primary">
                    Inventory Availability Check
                  </p>
                  <Badge
                    variant={
                      selectedRequest.inventory.shortage > 0
                        ? 'warning'
                        : 'success'
                    }
                    size="sm"
                    dot
                  >
                    {selectedRequest.inventory.shortage > 0
                      ? `Shortage: ${selectedRequest.inventory.shortage} ${selectedRequest.unit}`
                      : 'In Stock'}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                    <p className="text-[11px] text-ink-muted">Requested</p>
                    <p className="mt-0.5 tabular-nums text-lg font-semibold text-ink-primary">
                      {selectedRequest.inventory.requested}
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-surface p-3 text-center">
                    <p className="text-[11px] text-ink-muted">
                      Available Stock
                    </p>
                    <p className="mt-0.5 tabular-nums text-lg font-semibold text-success-700">
                      {selectedRequest.inventory.available}
                    </p>
                  </div>
                  <div
                    className={`rounded-[var(--radius-control)] border p-3 text-center ${
                      selectedRequest.inventory.shortage > 0
                        ? 'border-warning-200 bg-warning-50'
                        : 'border-success-200 bg-success-50'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-medium ${
                        selectedRequest.inventory.shortage > 0
                          ? 'text-warning-800'
                          : 'text-success-800'
                      }`}
                    >
                      Shortage
                    </p>
                    <p
                      className={`mt-0.5 tabular-nums text-lg font-bold ${
                        selectedRequest.inventory.shortage > 0
                          ? 'text-warning-800'
                          : 'text-success-800'
                      }`}
                    >
                      {selectedRequest.inventory.shortage}
                    </p>
                  </div>
                </div>

                {/* Visual coverage bar */}
                {selectedRequest.inventory.requested > 0 && (
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-success-500 transition-all"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (selectedRequest.inventory.available /
                                selectedRequest.inventory.requested) *
                                100,
                            ),
                          )}%`,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      {Math.min(
                        100,
                        Math.round(
                          (selectedRequest.inventory.available /
                            selectedRequest.inventory.requested) *
                            100,
                        ),
                      )}
                      % covered by existing inventory
                      {selectedRequest.inventory.shortage > 0
                        ? ` · ${selectedRequest.inventory.shortage} ${selectedRequest.unit} require supplier procurement`
                        : ''}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Description & Justification */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  Material Description
                </h3>
                <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                  {selectedRequest.materialDescription}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                  Business Justification
                </h3>
                <p className="rounded-[var(--radius-control)] border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink-secondary">
                  {selectedRequest.businessJustification}
                </p>
              </div>
            </div>

            {/* Request Timeline */}
            <div className="space-y-3 border-t border-border-subtle pt-5">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                Request Timeline
              </h3>
              <ActivityTimeline items={selectedRequest.timeline} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
