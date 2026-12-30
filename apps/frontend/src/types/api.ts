export type UserRole = 'employee' | 'finance' | 'management' | 'admin'

export interface CurrentUser {
  id: string
  email: string
  role: UserRole | string
  full_name: string
}

export interface HealthResponse {
  status: string
  service: string
  version: string
}

export interface BackendProcurementRequestCreate {
  item_name: string
  material_code: string
  quantity: number
  justification?: string | null
  cost_center?: string | null
}

export interface ApprovalRecordEntry {
  decision: 'APPROVED' | 'REJECTED'
  approver_id: string
  comments?: string | null
}

export interface BackendProcurementRequest {
  id: string
  requester_id: string
  item_name: string
  material_code: string
  requested_quantity: number
  available_inventory: number
  shortage_quantity: number
  justification?: string | null
  cost_center?: string | null
  status: string
  approvals: {
    finance?: ApprovalRecordEntry
    management?: ApprovalRecordEntry
    [key: string]: ApprovalRecordEntry | undefined
  }
  erp_transaction_id?: string | null
  created_at: string
}

export interface InventoryCheckPayload {
  material_code: string
  requested_quantity: number
}

export interface InventoryCheckResponse {
  material_code: string
  available_quantity: number
  requested_quantity: number
  shortage_quantity: number
  warehouse: string
}

export interface KnowledgeQueryPayload {
  query: string
}

export interface KnowledgeQueryResponse {
  answer: string
  citations: string[]
  source: string
}

export interface QuoteComparePayload {
  request_id: string
  material_code: string
  quantity: number
}

export interface BackendSupplierQuote {
  supplier_id: string
  supplier: string
  unit_price: number
  total_price: number
  currency: string
  warranty_years: number
  delivery_time_days: number
}

export interface QuoteCompareResponse {
  request_id: string
  currency: string
  quantity: number
  quotes: BackendSupplierQuote[]
  comparison_highlights: {
    lowest_price_supplier?: string
    fastest_delivery_supplier?: string
    longest_warranty_supplier?: string
    [key: string]: unknown
  }
  human_selection_required: boolean
}

export interface ApprovalDecisionPayload {
  request_id: string
  decision: 'APPROVED' | 'REJECTED'
  comments?: string | null
}

export interface ApprovalDecisionResponse {
  request_id: string
  approval_type: 'finance' | 'management'
  decision: string
  approver_id: string
  comments?: string | null
  request_status: string
}

export interface PurchaseRequisitionPayload {
  request_id: string
  supplier_id: string
  simulate_failure?: boolean
}

export interface PurchaseRequisitionResponse {
  transaction_id: string
  request_id: string
  status: string
  shortage_quantity: number
  idempotent_replay: boolean
}

export interface ERPTransactionResponse {
  transaction_id: string
  request_id: string
  status: string
  erp_system: string
  shortage_quantity: number
}

export interface BackendAuditEvent {
  id: string
  actor_id: string
  action: string
  entity_type: string
  entity_id: string
  details: Record<string, unknown>
  created_at: string
}
