import type { ActivityTimelineItem } from './dashboard'

export type SapTransactionStatus = 'Success' | 'Pending' | 'Failed'

export interface SapTransaction {
  id: string
  prNumber: string
  requestId: string
  materialId: string
  materialName: string
  category: string
  quantity: number
  unit: string
  supplierCode: string
  supplierName: string
  totalAmountInr: number
  transactionDate: string
  status: SapTransactionStatus
  companyCode: string
  plantCode: string
  plantName: string
  storageLocation: string
  purchasingGroup: string
  costCenter: string
  documentType: string
  erpMessage: string
  usesSharedSupplier?: boolean
  timeline: ReadonlyArray<ActivityTimelineItem>
}
