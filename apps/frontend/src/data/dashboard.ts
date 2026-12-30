import type { StatusVariant } from '../types/common'
import type {
  ActivityTimelineItem,
  DashboardKpi,
  MonthlyActivityDatum,
  ProcurementRequestRow,
  ProcurementStatus,
  StatusDistributionDatum,
} from '../types/dashboard'

export const STATUS_BADGE_VARIANT: Record<ProcurementStatus, StatusVariant> = {
  'Pending Review': 'warning',
  'In Sourcing': 'info',
  'Pending Approval': 'navy',
  Completed: 'success',
  Rejected: 'danger',
}

/**
 * KPI breakdown sums consistently:
 * 96 Completed + 14 Pending Approvals + 27 Pending Requests (15 Review + 12 Sourcing) + 11 Rejected = 148 Total
 */
export const DASHBOARD_KPIS: ReadonlyArray<DashboardKpi> = [
  {
    id: 'total-requests',
    title: 'Total Procurement Requests',
    value: 148,
    changeLabel: '+12.4%',
    trend: 'up',
    positiveIsGood: true,
    caption: 'vs. prior 30 days',
    variant: 'navy',
  },
  {
    id: 'pending-requests',
    title: 'Pending Requests',
    value: 27,
    changeLabel: '-4.2%',
    trend: 'down',
    positiveIsGood: false,
    caption: '15 review · 12 sourcing',
    variant: 'warning',
  },
  {
    id: 'pending-approvals',
    title: 'Pending Approvals',
    value: 14,
    changeLabel: '3 urgent',
    trend: 'neutral',
    caption: 'Finance & Management',
    variant: 'info',
  },
  {
    id: 'completed-purchases',
    title: 'Completed Purchases',
    value: 96,
    changeLabel: '+18.6%',
    trend: 'up',
    positiveIsGood: true,
    caption: 'SAP requisitions issued',
    variant: 'success',
  },
]

export const RECENT_PROCUREMENT_REQUESTS: ReadonlyArray<ProcurementRequestRow> =
  [
    {
      id: 'PR-2026-0148',
      product: 'Industrial Servo Motors (2.4 kW)',
      category: 'Automation Hardware',
      department: 'Manufacturing',
      quantity: 24,
      unit: 'units',
      requestDate: '29 Dec 2026',
      estimatedValue: '$42,800',
      status: 'Pending Approval',
    },
    {
      id: 'PR-2026-0147',
      product: 'Enterprise Rack Servers (2U Xeon)',
      category: 'IT Infrastructure',
      department: 'IT Operations',
      quantity: 6,
      unit: 'units',
      requestDate: '28 Dec 2026',
      estimatedValue: '$58,200',
      status: 'In Sourcing',
    },
    {
      id: 'PR-2026-0146',
      product: 'Hydraulic Valve Assemblies',
      category: 'Maintenance Parts',
      department: 'Plant Maintenance',
      quantity: 80,
      unit: 'sets',
      requestDate: '27 Dec 2026',
      estimatedValue: '$19,600',
      status: 'Pending Review',
    },
    {
      id: 'PR-2026-0145',
      product: 'Cleanroom ESD Workstations',
      category: 'Facility Equipment',
      department: 'R&D Lab',
      quantity: 12,
      unit: 'units',
      requestDate: '24 Dec 2026',
      estimatedValue: '$27,450',
      status: 'Completed',
    },
    {
      id: 'PR-2026-0144',
      product: 'High-Density Pallet Racking',
      category: 'Warehouse Systems',
      department: 'Logistics',
      quantity: 45,
      unit: 'bays',
      requestDate: '22 Dec 2026',
      estimatedValue: '$31,900',
      status: 'Completed',
    },
    {
      id: 'PR-2026-0143',
      product: 'Thermal Barcode Printers',
      category: 'Operations Hardware',
      department: 'Supply Chain',
      quantity: 18,
      unit: 'units',
      requestDate: '20 Dec 2026',
      estimatedValue: '$11,340',
      status: 'Pending Approval',
    },
    {
      id: 'PR-2026-0142',
      product: 'Precision CNC Carbide Tooling',
      category: 'Production Consumables',
      department: 'Manufacturing',
      quantity: 150,
      unit: 'pcs',
      requestDate: '18 Dec 2026',
      estimatedValue: '$22,500',
      status: 'Completed',
    },
    {
      id: 'PR-2026-0141',
      product: 'Legacy Display Monitors (24")',
      category: 'Office Hardware',
      department: 'Operations',
      quantity: 30,
      unit: 'units',
      requestDate: '16 Dec 2026',
      estimatedValue: '$6,900',
      status: 'Rejected',
    },
  ]

export const PROCUREMENT_ACTIVITY_TIMELINE: ReadonlyArray<ActivityTimelineItem> =
  [
    {
      id: 'act-1',
      stage: 'Request submitted',
      title: 'Requisition submitted for tooling replenishment',
      description: 'Manufacturing team raised request PR-2026-0142 for 150 pcs.',
      actor: 'Priya Nair · Manufacturing',
      timestamp: '18 Dec, 09:15 AM',
      referenceId: 'PR-2026-0142',
      status: 'completed',
    },
    {
      id: 'act-2',
      stage: 'Inventory checked',
      title: 'Warehouse stock verified below reorder threshold',
      description: '14 pcs remaining across Plant A & B (minimum threshold: 40).',
      actor: 'System · Inventory Check',
      timestamp: '18 Dec, 09:42 AM',
      status: 'completed',
    },
    {
      id: 'act-3',
      stage: 'Supplier selected',
      title: 'Preferred vendor shortlisted via comparison',
      description: 'Apex Precision Corp selected ($22,500 · 7-day lead time).',
      actor: 'Alex Morgan · Procurement',
      timestamp: '18 Dec, 11:20 AM',
      status: 'completed',
    },
    {
      id: 'act-4',
      stage: 'Finance approved',
      title: 'Budget allocation cleared under CC-4201',
      description: 'Verified against Q4 manufacturing consumables cap.',
      actor: 'Daniel Cho · Finance',
      timestamp: '18 Dec, 02:05 PM',
      status: 'completed',
    },
    {
      id: 'act-5',
      stage: 'Management approved',
      title: 'VP Operations sign-off recorded',
      description: 'Policy compliance check passed with zero exceptions.',
      actor: 'Sarah Jenkins · VP Ops',
      timestamp: '18 Dec, 04:30 PM',
      status: 'completed',
    },
    {
      id: 'act-6',
      stage: 'Purchase requisition created',
      title: 'SAP purchase requisition queued for posting',
      description: 'Reference SAP-REQ-88412 synced with ERP ledger.',
      actor: 'System · SAP Connector',
      timestamp: '18 Dec, 04:34 PM',
      referenceId: 'SAP-REQ-88412',
      status: 'current',
    },
  ]

export const REQUEST_STATUS_DISTRIBUTION: ReadonlyArray<StatusDistributionDatum> =
  [
    { name: 'Completed', value: 96, color: '#10b981' },
    { name: 'Pending Review', value: 15, color: '#f59e0b' },
    { name: 'Pending Approval', value: 14, color: '#16315b' },
    { name: 'In Sourcing', value: 12, color: '#3b82f6' },
    { name: 'Rejected', value: 11, color: '#94a3b8' },
  ]

export const MONTHLY_PROCUREMENT_ACTIVITY: ReadonlyArray<MonthlyActivityDatum> =
  [
    { month: 'Jul', submitted: 34, approved: 28, completed: 24 },
    { month: 'Aug', submitted: 41, approved: 35, completed: 31 },
    { month: 'Sep', submitted: 38, approved: 32, completed: 29 },
    { month: 'Oct', submitted: 46, approved: 40, completed: 36 },
    { month: 'Nov', submitted: 52, approved: 44, completed: 39 },
    { month: 'Dec', submitted: 58, approved: 48, completed: 43 },
  ]
