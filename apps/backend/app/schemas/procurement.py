from datetime import datetime, timezone
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class ProcurementRequestCreate(BaseModel):
    item_name: str = Field(..., min_length=1, max_length=200)
    material_code: str = Field(..., min_length=1, max_length=100)
    quantity: int = Field(..., gt=0, description="Requested quantity must be > 0")
    justification: Optional[str] = None
    cost_center: Optional[str] = None


class ProcurementRequestResponse(BaseModel):
    id: str
    requester_id: str
    item_name: str
    material_code: str
    requested_quantity: int
    available_inventory: int
    shortage_quantity: int
    justification: Optional[str] = None
    cost_center: Optional[str] = None
    status: str
    approvals: dict[str, Any] = Field(default_factory=dict)
    erp_transaction_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class InventoryCheckRequest(BaseModel):
    material_code: str
    requested_quantity: int = Field(..., gt=0)


class InventoryCheckResponse(BaseModel):
    material_code: str
    available_quantity: int
    requested_quantity: int
    shortage_quantity: int
    warehouse: str


class KnowledgeQueryRequest(BaseModel):
    query: str = Field(..., min_length=1)


class KnowledgeQueryResponse(BaseModel):
    answer: str
    citations: list[str]
    source: str = "ai-rag-service"


class QuoteCompareRequest(BaseModel):
    request_id: str
    material_code: str
    quantity: int = Field(..., gt=0)


class SupplierQuote(BaseModel):
    supplier_id: str
    supplier: str
    unit_price: float
    total_price: float
    currency: str
    warranty_years: float
    delivery_time_days: int


class QuoteCompareResponse(BaseModel):
    request_id: str
    currency: str
    quantity: int
    quotes: list[SupplierQuote]
    comparison_highlights: dict[str, Any] = Field(default_factory=dict)
    human_selection_required: bool = True


class ApprovalRequest(BaseModel):
    request_id: str
    decision: Literal["APPROVED", "REJECTED"]
    comments: Optional[str] = None


class ApprovalResponse(BaseModel):
    request_id: str
    approval_type: Literal["finance", "management"]
    decision: str
    approver_id: str
    comments: Optional[str] = None
    request_status: str


class PurchaseRequisitionRequest(BaseModel):
    request_id: str
    supplier_id: str = "SUP-DELL-01"
    simulate_failure: bool = False


class PurchaseRequisitionResponse(BaseModel):
    transaction_id: str
    request_id: str
    status: str
    shortage_quantity: int
    idempotent_replay: bool = False


class ERPTransactionResponse(BaseModel):
    transaction_id: str
    request_id: str
    status: str
    erp_system: str = "MOCK_SAP"
    shortage_quantity: int


class AuditEventResponse(BaseModel):
    id: str
    actor_id: str
    action: str
    entity_type: str
    entity_id: str
    details: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
