import type {
  ApprovalRequestRecord,
  ApprovalStageStatus,
  OverallApprovalStatus,
} from '../types/approval'
import type { StatusVariant } from '../types/common'

export const STAGE_STATUS_VARIANT: Record<ApprovalStageStatus, StatusVariant> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

export const OVERALL_STATUS_VARIANT: Record<
  OverallApprovalStatus,
  StatusVariant
> = {
  'Pending Finance Approval': 'warning',
  'Pending Management Approval': 'info',
  Approved: 'success',
  Rejected: 'danger',
}

export function deriveOverallApprovalStatus(
  record: ApprovalRequestRecord,
): OverallApprovalStatus {
  if (
    record.financeStage.status === 'Rejected' ||
    record.managementStage.status === 'Rejected'
  ) {
    return 'Rejected'
  }
  if (record.financeStage.status === 'Pending') {
    return 'Pending Finance Approval'
  }
  if (record.managementStage.status === 'Pending') {
    return 'Pending Management Approval'
  }
  return 'Approved'
}

export const INITIAL_APPROVAL_REQUESTS: ReadonlyArray<ApprovalRequestRecord> = [
  {
    id: 'apr-0148',
    requestId: 'PR-2026-0148',
    productName: 'Business Laptop',
    category: 'End-User Computing',
    department: 'IT Operations',
    plantLocation: 'HQ Campus — Bengaluru',
    requestedQuantity: 80,
    unit: 'units',
    selectedSupplierCode: 'Supplier B',
    selectedSupplierName: 'Apex Enterprise Computing',
    totalAmountInr: 4_160_000,
    requestDate: '30 Dec 2026',
    usesSharedSupplier: true,
    financeStage: {
      id: 'finance',
      title: 'Finance Approval',
      role: 'Stage 1 · Budget & Cost Center Verification',
      approverName: 'Daniel Cho · Finance Controller',
      costCenterOrScope: 'Cost Center CC-1104 (IT Hardware CapEx)',
      status: 'Pending',
    },
    managementStage: {
      id: 'management',
      title: 'Management Approval',
      role: 'Stage 2 · Executive Spend Authorization',
      approverName: 'Sarah Jenkins · VP Operations',
      costCenterOrScope: 'Delegation Tier 3 (Above ₹25,00,000)',
      status: 'Pending',
    },
    history: [
      {
        id: 'h-148-1',
        stage: 'Request submitted',
        title: 'Requisition raised by IT Operations',
        description:
          '100 Business Laptops requested; inventory check confirmed 20 on hand (80 to procure).',
        actor: 'Alex Morgan · IT Operations',
        timestamp: '30 Dec, 09:10 AM',
        referenceId: 'PR-2026-0148',
        status: 'completed',
      },
      {
        id: 'h-148-2',
        stage: 'Supplier selected',
        title: 'Quotation shortlisted for approval',
        description:
          'Comparison completed across 3 OEM distributors; forwarded for two-stage authorization.',
        actor: 'Procurement Sourcing',
        timestamp: '30 Dec, 10:05 AM',
        status: 'completed',
      },
      {
        id: 'h-148-3',
        stage: 'Finance Approval pending',
        title: 'Awaiting Stage 1 decision',
        description:
          'Demo workflow waiting for simulated Finance Controller sign-off.',
        actor: 'Daniel Cho · Finance',
        timestamp: 'Awaiting action',
        status: 'current',
      },
    ],
  },
  {
    id: 'apr-0147',
    requestId: 'PR-2026-0147',
    productName: 'Industrial Servo Motors (2.4 kW)',
    category: 'Automation Hardware',
    department: 'Manufacturing',
    plantLocation: 'Plant A — Pune',
    requestedQuantity: 18,
    unit: 'units',
    selectedSupplierCode: 'Supplier A',
    selectedSupplierName: 'Kinetix Motion Systems',
    totalAmountInr: 1_980_000,
    requestDate: '29 Dec 2026',
    financeStage: {
      id: 'finance',
      title: 'Finance Approval',
      role: 'Stage 1 · Budget & Cost Center Verification',
      approverName: 'Daniel Cho · Finance Controller',
      costCenterOrScope: 'Cost Center CC-4208 (Line 4 Expansion)',
      status: 'Approved',
      comment: 'Verified within Q4 capital equipment budget allocation.',
      decidedAt: '29 Dec 2026, 04:10 PM',
    },
    managementStage: {
      id: 'management',
      title: 'Management Approval',
      role: 'Stage 2 · Executive Spend Authorization',
      approverName: 'Sarah Jenkins · VP Operations',
      costCenterOrScope: 'Plant Capital Expenditure Sign-Off',
      status: 'Pending',
    },
    history: [
      {
        id: 'h-147-1',
        stage: 'Request submitted',
        title: 'Manufacturing raised motor requisition',
        description: 'Net shortfall of 18 units for Line 4 assembly cell.',
        actor: 'Priya Nair · Manufacturing',
        timestamp: '29 Dec, 10:05 AM',
        referenceId: 'PR-2026-0147',
        status: 'completed',
      },
      {
        id: 'h-147-2',
        stage: 'Finance Approved (Demo)',
        title: 'Budget allocation verified',
        description: 'Verified within Q4 capital equipment budget allocation.',
        actor: 'Daniel Cho · Finance',
        timestamp: '29 Dec, 04:10 PM',
        status: 'completed',
      },
      {
        id: 'h-147-3',
        stage: 'Management Approval pending',
        title: 'Awaiting Stage 2 decision',
        description: 'Routed to VP Operations for final demo authorization.',
        actor: 'Sarah Jenkins · VP Ops',
        timestamp: 'Awaiting action',
        status: 'current',
      },
    ],
  },
  {
    id: 'apr-0144',
    requestId: 'PR-2026-0144',
    productName: 'Cleanroom ESD Workstations',
    category: 'Facility Equipment',
    department: 'R&D Lab',
    plantLocation: 'R&D Center — Hyderabad',
    requestedQuantity: 10,
    unit: 'units',
    selectedSupplierCode: 'Supplier B',
    selectedSupplierName: 'Apex Lab Solutions',
    totalAmountInr: 1_240_000,
    requestDate: '23 Dec 2026',
    financeStage: {
      id: 'finance',
      title: 'Finance Approval',
      role: 'Stage 1 · Budget & Cost Center Verification',
      approverName: 'Daniel Cho · Finance Controller',
      costCenterOrScope: 'Cost Center CC-5012 (R&D Lab Upgrade)',
      status: 'Approved',
      comment: 'Approved under approved FY26 R&D lab expansion fund.',
      decidedAt: '24 Dec 2026, 10:10 AM',
    },
    managementStage: {
      id: 'management',
      title: 'Management Approval',
      role: 'Stage 2 · Executive Spend Authorization',
      approverName: 'Sarah Jenkins · VP Operations',
      costCenterOrScope: 'Final Hardware Authorization',
      status: 'Approved',
      comment: 'Proceed with standard Net-30 PO issuance.',
      decidedAt: '24 Dec 2026, 01:05 PM',
    },
    history: [
      {
        id: 'h-144-1',
        stage: 'Request submitted',
        title: 'R&D Lab raised workstation request',
        description: '10 units needed after allocating 2 surplus units.',
        actor: 'Meera Kulkarni · R&D Lab',
        timestamp: '23 Dec, 11:00 AM',
        referenceId: 'PR-2026-0144',
        status: 'completed',
      },
      {
        id: 'h-144-2',
        stage: 'Finance Approved (Demo)',
        title: 'Cleared by Finance Controller',
        description: 'Approved under approved FY26 R&D lab expansion fund.',
        actor: 'Daniel Cho · Finance',
        timestamp: '24 Dec, 10:10 AM',
        status: 'completed',
      },
      {
        id: 'h-144-3',
        stage: 'Management Approved (Demo)',
        title: 'Final sign-off recorded',
        description: 'Proceed with standard Net-30 PO issuance.',
        actor: 'Sarah Jenkins · VP Ops',
        timestamp: '24 Dec, 01:05 PM',
        status: 'completed',
      },
    ],
  },
]
