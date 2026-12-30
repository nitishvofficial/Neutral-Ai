import type {
  AuditActionCategory,
  AuditEventStatus,
  AuditLogEvent,
} from '../types/audit'
import type { SelectOption, StatusVariant } from '../types/common'

export const AUDIT_STATUS_BADGE_VARIANT: Record<
  AuditEventStatus,
  StatusVariant
> = {
  Success: 'success',
  Warning: 'warning',
  Failed: 'danger',
}

export const AUDIT_ACTION_BADGE_VARIANT: Record<
  AuditActionCategory,
  StatusVariant
> = {
  'Request Created': 'navy',
  'Inventory Checked': 'info',
  'Supplier Selected': 'info',
  'Finance Approval': 'success',
  'Management Approval': 'success',
  'SAP Sync': 'neutral',
  'Policy Query': 'navy',
}

export const AUDIT_ACTION_FILTER_OPTIONS: ReadonlyArray<
  SelectOption<'all' | AuditActionCategory>
> = [
  { label: 'All actions', value: 'all' },
  { label: 'Request Created', value: 'Request Created' },
  { label: 'Inventory Checked', value: 'Inventory Checked' },
  { label: 'Supplier Selected', value: 'Supplier Selected' },
  { label: 'Finance Approval', value: 'Finance Approval' },
  { label: 'Management Approval', value: 'Management Approval' },
  { label: 'SAP Sync', value: 'SAP Sync' },
  { label: 'Policy Query', value: 'Policy Query' },
]

export const AUDIT_STATUS_FILTER_OPTIONS: ReadonlyArray<
  SelectOption<'all' | AuditEventStatus>
> = [
  { label: 'All statuses', value: 'all' },
  { label: 'Success', value: 'Success' },
  { label: 'Warning', value: 'Warning' },
  { label: 'Failed', value: 'Failed' },
]

export const AUDIT_DATE_FILTER_OPTIONS: ReadonlyArray<SelectOption> = [
  { label: 'All dates', value: 'all' },
  { label: '30 Dec 2026', value: '2026-12-30' },
  { label: '29 Dec 2026', value: '2026-12-29' },
  { label: '27 Dec 2026', value: '2026-12-27' },
  { label: '24 Dec 2026', value: '2026-12-24' },
  { label: '21 Dec 2026', value: '2026-12-21' },
]

export const AUDIT_LOG_EVENTS: ReadonlyArray<AuditLogEvent> = [
  {
    id: 'EVT-9048',
    user: 'Alex Morgan',
    userRole: 'Procurement Lead',
    department: 'IT Operations',
    action: 'Supplier Selected',
    actionSummary: 'Shortlisted Supplier B (Apex Enterprise Computing) for 80 laptops',
    relatedRequest: 'PR-2026-0148',
    date: '2026-12-30',
    time: '10:05 AM',
    dateTimeDisplay: '30 Dec 2026, 10:05 AM',
    status: 'Success',
    ipAddress: '10.24.18.42',
    sourceModule: 'Supplier Comparison',
    details:
      'Selected Supplier B quotation at ₹52,000/unit (₹41,60,000 total) with 3-year on-site warranty and Net 45 terms.',
    metadata: [
      { label: 'Material', value: 'MAT-1001 · Business Laptop' },
      { label: 'Quantity', value: '80 units (shortfall)' },
      { label: 'Total Quote', value: '₹41,60,000' },
      { label: 'Next Stage', value: 'Finance Approval' },
    ],
  },
  {
    id: 'EVT-9047',
    user: 'Alex Morgan',
    userRole: 'Procurement Lead',
    department: 'IT Operations',
    action: 'Policy Query',
    actionSummary: 'Queried bulk laptop approval requirements in AI Policy Assistant',
    relatedRequest: 'PR-2026-0148',
    date: '2026-12-30',
    time: '09:20 AM',
    dateTimeDisplay: '30 Dec 2026, 09:20 AM',
    status: 'Success',
    ipAddress: '10.24.18.42',
    sourceModule: 'AI Policy Assistant',
    details:
      'Reviewed POL-IT-204 Section 4.3 confirming mandatory stock verification, three vendor quotes, Finance sign-off, and Management approval.',
    metadata: [
      { label: 'Policy Reference', value: 'POL-IT-204 (v4.2)' },
      { label: 'Section', value: 'Section 4.3' },
      { label: 'Mode', value: 'Demo Preview' },
    ],
  },
  {
    id: 'EVT-9046',
    user: 'System · Inventory Check',
    userRole: 'Automated Check',
    department: 'IT Operations',
    action: 'Inventory Checked',
    actionSummary: 'Stock shortage of 80 Business Laptops flagged at HQ Campus',
    relatedRequest: 'PR-2026-0148',
    date: '2026-12-30',
    time: '09:18 AM',
    dateTimeDisplay: '30 Dec 2026, 09:18 AM',
    status: 'Warning',
    ipAddress: '10.24.0.12',
    sourceModule: 'Inventory Management',
    details:
      'Compared 100 requested units against 20 available units in bin IT-WH-A12. Net shortfall of 80 units routed to supplier sourcing.',
    metadata: [
      { label: 'Requested', value: '100 units' },
      { label: 'Available', value: '20 units' },
      { label: 'Shortage', value: '80 units' },
      { label: 'Plant', value: 'HQ Campus — Bengaluru' },
    ],
  },
  {
    id: 'EVT-9045',
    user: 'Alex Morgan',
    userRole: 'Procurement Lead',
    department: 'IT Operations',
    action: 'Request Created',
    actionSummary: 'Submitted procurement request for 100 Business Laptops',
    relatedRequest: 'PR-2026-0148',
    date: '2026-12-30',
    time: '09:10 AM',
    dateTimeDisplay: '30 Dec 2026, 09:10 AM',
    status: 'Success',
    ipAddress: '10.24.18.42',
    sourceModule: 'Procurement Requests',
    details:
      'Created requisition PR-2026-0148 for Q1 2027 engineering onboarding cohort and hardware lifecycle refresh.',
    metadata: [
      { label: 'Department', value: 'IT Operations' },
      { label: 'Plant', value: 'HQ Campus — Bengaluru' },
      { label: 'Initial Status', value: 'Pending Review' },
    ],
  },
  {
    id: 'EVT-9044',
    user: 'Daniel Cho',
    userRole: 'Finance Controller',
    department: 'Finance & Admin',
    action: 'Finance Approval',
    actionSummary: 'Approved Stage 1 budget verification for Industrial Servo Motors',
    relatedRequest: 'PR-2026-0147',
    date: '2026-12-29',
    time: '04:10 PM',
    dateTimeDisplay: '29 Dec 2026, 04:10 PM',
    status: 'Success',
    ipAddress: '10.24.22.19',
    sourceModule: 'Approval Workflow',
    details:
      'Verified ₹19,80,000 spend against Q4 capital equipment allocation under cost center CC-4208.',
    metadata: [
      { label: 'Cost Center', value: 'CC-4208' },
      { label: 'Stage', value: 'Stage 1 — Finance' },
      { label: 'Next Stage', value: 'Management Approval' },
    ],
  },
  {
    id: 'EVT-9043',
    user: 'Priya Nair',
    userRole: 'Plant Operations Lead',
    department: 'Manufacturing',
    action: 'Request Created',
    actionSummary: 'Submitted requisition for 24 Industrial Servo Motors (2.4 kW)',
    relatedRequest: 'PR-2026-0147',
    date: '2026-12-29',
    time: '10:05 AM',
    dateTimeDisplay: '29 Dec 2026, 10:05 AM',
    status: 'Success',
    ipAddress: '10.24.31.11',
    sourceModule: 'Procurement Requests',
    details:
      'Raised Line 4 assembly cell expansion requisition for Plant A — Pune.',
    metadata: [
      { label: 'Quantity', value: '24 units' },
      { label: 'Plant', value: 'Plant A — Pune' },
    ],
  },
  {
    id: 'EVT-9042',
    user: 'System · Mock SAP Connector',
    userRole: 'Automated Sync',
    department: 'Plant Maintenance',
    action: 'SAP Sync',
    actionSummary: 'Mock SAP posting failed: Cost center CC-4990 locked for period 12/2026',
    relatedRequest: 'PR-2026-0145',
    date: '2026-12-27',
    time: '11:21 AM',
    dateTimeDisplay: '27 Dec 2026, 11:21 AM',
    status: 'Failed',
    ipAddress: '10.24.0.45',
    sourceModule: 'SAP Transactions',
    details:
      'Simulated SAP error ME083 returned for SAP-PR-45001888. Cost center CC-4990 requires period unlock or mapping update.',
    metadata: [
      { label: 'SAP PR', value: 'SAP-PR-45001888' },
      { label: 'Error Code', value: 'ME083 (Mock)' },
      { label: 'Cost Center', value: 'CC-4990' },
    ],
  },
  {
    id: 'EVT-9041',
    user: 'System · Mock SAP Connector',
    userRole: 'Automated Sync',
    department: 'R&D Lab',
    action: 'SAP Sync',
    actionSummary: 'Posted purchase requisition SAP-PR-45001914 (Cleanroom ESD Workstations)',
    relatedRequest: 'PR-2026-0144',
    date: '2026-12-24',
    time: '01:12 PM',
    dateTimeDisplay: '24 Dec 2026, 01:12 PM',
    status: 'Success',
    ipAddress: '10.24.0.45',
    sourceModule: 'SAP Transactions',
    details:
      'Simulated ERP handoff completed after Finance and Management approvals were recorded.',
    metadata: [
      { label: 'SAP PR', value: 'SAP-PR-45001914' },
      { label: 'Amount', value: '₹12,40,000' },
      { label: 'Plant', value: 'HYD2 · R&D Center' },
    ],
  },
  {
    id: 'EVT-9040',
    user: 'Sarah Jenkins',
    userRole: 'VP Operations',
    department: 'Executive Management',
    action: 'Management Approval',
    actionSummary: 'Approved Stage 2 authorization for Cleanroom ESD Workstations',
    relatedRequest: 'PR-2026-0144',
    date: '2026-12-24',
    time: '01:05 PM',
    dateTimeDisplay: '24 Dec 2026, 01:05 PM',
    status: 'Success',
    ipAddress: '10.24.10.08',
    sourceModule: 'Approval Workflow',
    details:
      'Executive authorization granted with standard Net-30 payment terms.',
    metadata: [
      { label: 'Stage', value: 'Stage 2 — Management' },
      { label: 'Cost Center', value: 'CC-5012' },
    ],
  },
  {
    id: 'EVT-9039',
    user: 'System · Mock SAP Connector',
    userRole: 'Automated Sync',
    department: 'Logistics',
    action: 'SAP Sync',
    actionSummary: 'Posted purchase requisition SAP-PR-45001902 (Thermal Barcode Printers)',
    relatedRequest: 'PR-2026-0143',
    date: '2026-12-21',
    time: '04:15 PM',
    dateTimeDisplay: '21 Dec 2026, 04:15 PM',
    status: 'Success',
    ipAddress: '10.24.0.45',
    sourceModule: 'SAP Transactions',
    details:
      'Confirmed mock ERP posting for 14 thermal barcode printers at Distribution Hub — Mumbai.',
    metadata: [
      { label: 'SAP PR', value: 'SAP-PR-45001902' },
      { label: 'Amount', value: '₹7,98,000' },
    ],
  },
]
