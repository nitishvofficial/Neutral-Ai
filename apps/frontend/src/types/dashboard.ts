import type { StatusVariant } from './common'

export type ProcurementStatus =
  | 'Pending Review'
  | 'In Sourcing'
  | 'Pending Approval'
  | 'Completed'
  | 'Rejected'

export interface ProcurementRequestRow {
  id: string
  product: string
  category: string
  department: string
  quantity: number
  unit: string
  requestDate: string
  estimatedValue: string
  status: ProcurementStatus
}

export type ActivityStageStatus = 'completed' | 'current' | 'upcoming'

export interface ActivityTimelineItem {
  id: string
  stage: string
  title: string
  description: string
  actor: string
  timestamp: string
  referenceId?: string
  status: ActivityStageStatus
}

export interface StatusDistributionDatum {
  name: string
  value: number
  color: string
}

export interface MonthlyActivityDatum {
  month: string
  submitted: number
  approved: number
  completed: number
}

export type KpiTrendDirection = 'up' | 'down' | 'neutral'

export interface DashboardKpi {
  id: string
  title: string
  value: number
  changeLabel: string
  trend: KpiTrendDirection
  /** True when a downward change is positive (e.g., fewer pending items). */
  positiveIsGood?: boolean
  caption: string
  variant: StatusVariant
}
