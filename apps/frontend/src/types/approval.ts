import type { ActivityTimelineItem } from './dashboard'

export type ApprovalStageStatus = 'Pending' | 'Approved' | 'Rejected'

export type ApprovalStageId = 'finance' | 'management'

export type OverallApprovalStatus =
  | 'Pending Finance Approval'
  | 'Pending Management Approval'
  | 'Approved'
  | 'Rejected'

export interface ApprovalStageState {
  id: ApprovalStageId
  title: string
  role: string
  approverName: string
  costCenterOrScope: string
  status: ApprovalStageStatus
  comment?: string
  decidedAt?: string
}

export interface ApprovalRequestRecord {
  id: string
  requestId: string
  productName: string
  category: string
  department: string
  plantLocation: string
  requestedQuantity: number
  unit: string
  selectedSupplierName: string
  selectedSupplierCode: string
  totalAmountInr: number
  requestDate: string
  financeStage: ApprovalStageState
  managementStage: ApprovalStageState
  history: ActivityTimelineItem[]
  usesSharedSupplier?: boolean
}
