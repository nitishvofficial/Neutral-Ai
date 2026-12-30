import type { ActivityTimelineItem, ProcurementStatus } from './dashboard'

export interface InventorySnapshot {
  requested: number
  available: number
  shortage: number
}

export interface ProcurementRequest {
  id: string
  materialName: string
  materialDescription: string
  category: string
  quantity: number
  unit: string
  department: string
  plantLocation: string
  requestDate: string
  requestedBy: string
  businessJustification: string
  status: ProcurementStatus
  inventory?: InventorySnapshot
  timeline: ReadonlyArray<ActivityTimelineItem>
}

export interface CreateProcurementRequestValues {
  materialName: string
  materialDescription: string
  quantity: string
  department: string
  plantLocation: string
  businessJustification: string
}

export type CreateProcurementRequestErrors = Partial<
  Record<keyof CreateProcurementRequestValues, string>
>
