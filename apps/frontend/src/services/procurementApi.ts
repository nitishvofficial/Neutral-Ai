import type {
  ApprovalDecisionPayload,
  ApprovalDecisionResponse,
  BackendAuditEvent,
  BackendProcurementRequest,
  BackendProcurementRequestCreate,
  CurrentUser,
  ERPTransactionResponse,
  HealthResponse,
  InventoryCheckPayload,
  InventoryCheckResponse,
  KnowledgeQueryPayload,
  KnowledgeQueryResponse,
  PurchaseRequisitionPayload,
  PurchaseRequisitionResponse,
  QuoteComparePayload,
  QuoteCompareResponse,
} from '../types/api'
import { apiClient } from './api'

export const procurementApi = {
  async healthCheck(): Promise<HealthResponse> {
    const { data } = await apiClient.get<HealthResponse>('/health')
    return data
  },

  async getMe(): Promise<CurrentUser> {
    const { data } = await apiClient.get<CurrentUser>('/me')
    return data
  },

  async createRequest(
    payload: BackendProcurementRequestCreate,
  ): Promise<BackendProcurementRequest> {
    const { data } = await apiClient.post<BackendProcurementRequest>(
      '/requests',
      payload,
    )
    return data
  },

  async listRequests(): Promise<BackendProcurementRequest[]> {
    const { data } = await apiClient.get<BackendProcurementRequest[]>('/requests')
    return data
  },

  async getRequest(requestId: string): Promise<BackendProcurementRequest> {
    const { data } = await apiClient.get<BackendProcurementRequest>(
      `/requests/${encodeURIComponent(requestId)}`,
    )
    return data
  },

  async checkInventory(
    payload: InventoryCheckPayload,
  ): Promise<InventoryCheckResponse> {
    const { data } = await apiClient.post<InventoryCheckResponse>(
      '/inventory/check',
      payload,
    )
    return data
  },

  async queryKnowledge(
    payload: KnowledgeQueryPayload,
  ): Promise<KnowledgeQueryResponse> {
    const { data } = await apiClient.post<KnowledgeQueryResponse>(
      '/knowledge/query',
      payload,
    )
    return data
  },

  async compareQuotes(
    payload: QuoteComparePayload,
  ): Promise<QuoteCompareResponse> {
    const { data } = await apiClient.post<QuoteCompareResponse>(
      '/quotes/compare',
      payload,
    )
    return data
  },

  async approveFinance(
    payload: ApprovalDecisionPayload,
  ): Promise<ApprovalDecisionResponse> {
    const { data } = await apiClient.post<ApprovalDecisionResponse>(
      '/approvals/finance',
      payload,
    )
    return data
  },

  async approveManagement(
    payload: ApprovalDecisionPayload,
  ): Promise<ApprovalDecisionResponse> {
    const { data } = await apiClient.post<ApprovalDecisionResponse>(
      '/approvals/management',
      payload,
    )
    return data
  },

  async createPurchaseRequisition(
    payload: PurchaseRequisitionPayload,
    idempotencyKey?: string,
  ): Promise<PurchaseRequisitionResponse> {
    const { data } = await apiClient.post<PurchaseRequisitionResponse>(
      '/erp/purchase-requisition',
      payload,
      {
        headers: idempotencyKey
          ? { 'Idempotency-Key': idempotencyKey }
          : undefined,
      },
    )
    return data
  },

  async verifyErpTransaction(
    transactionId: string,
  ): Promise<ERPTransactionResponse> {
    const { data } = await apiClient.get<ERPTransactionResponse>(
      `/erp/transactions/${encodeURIComponent(transactionId)}`,
    )
    return data
  },

  async listAuditEvents(): Promise<BackendAuditEvent[]> {
    const { data } = await apiClient.get<BackendAuditEvent[]>('/audit/events')
    return data
  },
}
