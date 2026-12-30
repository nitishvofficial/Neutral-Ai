export type AuditEventStatus = 'Success' | 'Warning' | 'Failed'

export type AuditActionCategory =
  | 'Request Created'
  | 'Inventory Checked'
  | 'Supplier Selected'
  | 'Finance Approval'
  | 'Management Approval'
  | 'SAP Sync'
  | 'Policy Query'

export interface AuditLogEvent {
  id: string
  user: string
  userRole: string
  department: string
  action: AuditActionCategory
  actionSummary: string
  relatedRequest: string
  date: string
  time: string
  dateTimeDisplay: string
  status: AuditEventStatus
  ipAddress: string
  sourceModule: string
  details: string
  metadata: ReadonlyArray<{ label: string; value: string }>
}
