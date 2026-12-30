from typing import Optional
from fastapi import APIRouter, Depends, Header, Response, status

from app.core.security import CurrentUser, get_current_user, require_roles
from app.db.repository import repo
from app.schemas.procurement import (
    ApprovalRequest,
    ApprovalResponse,
    AuditEventResponse,
    ERPTransactionResponse,
    InventoryCheckRequest,
    InventoryCheckResponse,
    KnowledgeQueryRequest,
    KnowledgeQueryResponse,
    ProcurementRequestCreate,
    ProcurementRequestResponse,
    PurchaseRequisitionRequest,
    PurchaseRequisitionResponse,
    QuoteCompareRequest,
    QuoteCompareResponse,
)
from app.services.ai_service import ai_service
from app.services.procurement_service import procurement_service

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "neutral-ai-backend", "version": "1.0.0"}


@router.get("/me", response_model=CurrentUser)
def get_me(user: CurrentUser = Depends(get_current_user)):
    return user


@router.post("/requests", response_model=ProcurementRequestResponse, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: ProcurementRequestCreate,
    user: CurrentUser = Depends(get_current_user),
):
    return procurement_service.create_request(payload, user)


@router.get("/requests", response_model=list[ProcurementRequestResponse])
def list_requests(user: CurrentUser = Depends(get_current_user)):
    return procurement_service.list_requests(user)


@router.get("/requests/{request_id}", response_model=ProcurementRequestResponse)
def get_request(request_id: str, user: CurrentUser = Depends(get_current_user)):
    return procurement_service.get_request(request_id, user)


@router.post("/inventory/check", response_model=InventoryCheckResponse)
def check_inventory(
    payload: InventoryCheckRequest,
    user: CurrentUser = Depends(get_current_user),
):
    return procurement_service.check_inventory(payload.material_code, payload.requested_quantity)


@router.post("/knowledge/query", response_model=KnowledgeQueryResponse)
def query_knowledge(
    payload: KnowledgeQueryRequest,
    user: CurrentUser = Depends(get_current_user),
):
    result = ai_service.query_policy(payload.query)
    repo.add_audit_event(
        actor_id=user.id,
        action="AI_POLICY_QUERIED",
        entity_type="knowledge_query",
        entity_id="policy-rag",
        details={"citations_count": len(result.citations)},
    )
    return result


@router.post("/quotes/compare", response_model=QuoteCompareResponse)
def compare_quotes(
    payload: QuoteCompareRequest,
    user: CurrentUser = Depends(get_current_user),
):
    result = ai_service.compare_quotes(payload.request_id, payload.material_code, payload.quantity)
    repo.add_audit_event(
        actor_id=user.id,
        action="QUOTES_COMPARED",
        entity_type="procurement_request",
        entity_id=payload.request_id,
        details={"quantity": payload.quantity, "suppliers_count": len(result.quotes)},
    )
    return result


@router.post("/approvals/finance", response_model=ApprovalResponse)
def approve_finance(
    payload: ApprovalRequest,
    user: CurrentUser = Depends(get_current_user),
):
    require_roles("finance", "admin")(user)
    return procurement_service.process_approval("finance", payload, user)


@router.post("/approvals/management", response_model=ApprovalResponse)
def approve_management(
    payload: ApprovalRequest,
    user: CurrentUser = Depends(get_current_user),
):
    require_roles("management", "admin")(user)
    return procurement_service.process_approval("management", payload, user)


@router.post(
    "/erp/purchase-requisition",
    response_model=PurchaseRequisitionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_purchase_requisition(
    payload: PurchaseRequisitionRequest,
    response: Response,
    idempotency_key: Optional[str] = Header(default=None, alias="Idempotency-Key"),
    user: CurrentUser = Depends(get_current_user),
):
    key = idempotency_key or payload.request_id
    result = procurement_service.create_purchase_requisition(payload, key, user)
    if result.idempotent_replay:
        response.status_code = status.HTTP_200_OK
    return result


@router.get("/erp/transactions/{transaction_id}", response_model=ERPTransactionResponse)
def verify_erp_transaction(
    transaction_id: str,
    user: CurrentUser = Depends(get_current_user),
):
    return procurement_service.verify_erp_transaction(transaction_id)


@router.get("/audit/events", response_model=list[AuditEventResponse])
def list_audit_events(user: CurrentUser = Depends(get_current_user)):
    require_roles("finance", "management", "admin")(user)
    return [AuditEventResponse(**e) for e in repo.list_audit_events()]
