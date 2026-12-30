from fastapi import HTTPException, status

from app.core.security import CurrentUser
from app.db.repository import repo
from app.integrations.mock.mock_erp_adapter import mock_erp
from app.schemas.procurement import (
    ApprovalRequest,
    ApprovalResponse,
    ERPTransactionResponse,
    InventoryCheckResponse,
    ProcurementRequestCreate,
    ProcurementRequestResponse,
    PurchaseRequisitionRequest,
    PurchaseRequisitionResponse,
)


class ProcurementService:
    def check_inventory(self, material_code: str, requested_quantity: int) -> InventoryCheckResponse:
        inv = mock_erp.lookup_inventory(material_code)
        available = inv["available_quantity"]
        shortage = max(0, requested_quantity - available)
        return InventoryCheckResponse(
            material_code=material_code,
            available_quantity=available,
            requested_quantity=requested_quantity,
            shortage_quantity=shortage,
            warehouse=inv["warehouse"],
        )

    def create_request(self, payload: ProcurementRequestCreate, user: CurrentUser) -> ProcurementRequestResponse:
        inv_check = self.check_inventory(payload.material_code, payload.quantity)
        record = repo.create_request(
            {
                "requester_id": user.id,
                "item_name": payload.item_name,
                "material_code": payload.material_code,
                "requested_quantity": payload.quantity,
                "available_inventory": inv_check.available_quantity,
                "shortage_quantity": inv_check.shortage_quantity,
                "justification": payload.justification,
                "cost_center": payload.cost_center,
                "status": "PENDING_APPROVAL",
                "erp_transaction_id": None,
            }
        )
        repo.add_audit_event(
            actor_id=user.id,
            action="REQUEST_CREATED",
            entity_type="procurement_request",
            entity_id=record["id"],
            details={"shortage_quantity": inv_check.shortage_quantity},
        )
        return ProcurementRequestResponse(**record, approvals={})

    def get_request(self, request_id: str, user: CurrentUser) -> ProcurementRequestResponse:
        record = repo.get_request(request_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
        if user.role == "employee" and record["requester_id"] != user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to view this request")
        approvals = repo.get_approvals(request_id)
        return ProcurementRequestResponse(**record, approvals=approvals)

    def list_requests(self, user: CurrentUser) -> list[ProcurementRequestResponse]:
        records = repo.list_requests()
        if user.role == "employee":
            records = [r for r in records if r["requester_id"] == user.id]
        return [
            ProcurementRequestResponse(**r, approvals=repo.get_approvals(r["id"]))
            for r in records
        ]

    def process_approval(
        self, approval_type: str, payload: ApprovalRequest, user: CurrentUser
    ) -> ApprovalResponse:
        record = repo.get_request(payload.request_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")

        if record["requester_id"] == user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Self-approval is not permitted",
            )

        if record["status"] == "REJECTED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot approve or modify a rejected request",
            )

        existing_approvals = repo.get_approvals(payload.request_id)
        if approval_type in existing_approvals:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"{approval_type.capitalize()} approval has already been recorded",
            )

        repo.set_approval(
            payload.request_id,
            approval_type,
            {
                "decision": payload.decision,
                "approver_id": user.id,
                "comments": payload.comments,
            },
        )

        approvals = repo.get_approvals(payload.request_id)
        fin_approved = approvals.get("finance", {}).get("decision") == "APPROVED"
        mgt_approved = approvals.get("management", {}).get("decision") == "APPROVED"

        if payload.decision == "REJECTED":
            new_status = "REJECTED"
        elif fin_approved and mgt_approved:
            new_status = "APPROVED"
        elif fin_approved:
            new_status = "FINANCE_APPROVED"
        elif mgt_approved:
            new_status = "MANAGEMENT_APPROVED"
        else:
            new_status = "PENDING_APPROVAL"

        repo.update_request_status(payload.request_id, new_status)
        repo.add_audit_event(
            actor_id=user.id,
            action=f"{approval_type.upper()}_{payload.decision}",
            entity_type="procurement_request",
            entity_id=payload.request_id,
            details={"comments": payload.comments, "new_status": new_status},
        )

        return ApprovalResponse(
            request_id=payload.request_id,
            approval_type=approval_type,  # type: ignore[arg-type]
            decision=payload.decision,
            approver_id=user.id,
            comments=payload.comments,
            request_status=new_status,
        )

    def create_purchase_requisition(
        self, payload: PurchaseRequisitionRequest, idempotency_key: str, user: CurrentUser
    ) -> PurchaseRequisitionResponse:
        existing = repo.get_transaction_by_idempotency(idempotency_key)
        if existing:
            return PurchaseRequisitionResponse(
                transaction_id=existing["transaction_id"],
                request_id=existing["request_id"],
                status=existing["status"],
                shortage_quantity=existing["shortage_quantity"],
                idempotent_replay=True,
            )

        record = repo.get_request(payload.request_id)
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")

        if user.role == "employee" and record["requester_id"] != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to create purchase requisition for this request",
            )

        approvals = repo.get_approvals(payload.request_id)
        if (
            approvals.get("finance", {}).get("decision") != "APPROVED"
            or approvals.get("management", {}).get("decision") != "APPROVED"
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Both Finance and Management approvals are required before PR creation",
            )

        try:
            erp_res = mock_erp.create_purchase_requisition(
                request_id=payload.request_id,
                material_code=record["material_code"],
                quantity=record["shortage_quantity"],
                supplier_id=payload.supplier_id,
                simulate_failure=payload.simulate_failure,
            )
        except RuntimeError as exc:
            repo.update_request_status(payload.request_id, "ERP_FAILED")
            repo.add_audit_event(
                actor_id=user.id,
                action="ERP_PR_FAILED",
                entity_type="procurement_request",
                entity_id=payload.request_id,
                details={"error": str(exc)},
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Simulated ERP failure: {exc}",
            ) from exc

        repo.save_transaction(idempotency_key, erp_res)
        record["erp_transaction_id"] = erp_res["transaction_id"]
        repo.update_request_status(payload.request_id, "PR_CREATED")
        repo.add_audit_event(
            actor_id=user.id,
            action="ERP_PR_CREATED",
            entity_type="erp_transaction",
            entity_id=erp_res["transaction_id"],
            details={"request_id": payload.request_id, "shortage_quantity": record["shortage_quantity"]},
        )

        return PurchaseRequisitionResponse(
            transaction_id=erp_res["transaction_id"],
            request_id=payload.request_id,
            status=erp_res["status"],
            shortage_quantity=record["shortage_quantity"],
            idempotent_replay=False,
        )

    def verify_erp_transaction(self, transaction_id: str) -> ERPTransactionResponse:
        tx = repo.get_transaction(transaction_id)
        if not tx:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ERP transaction not found")
        verified = mock_erp.verify_transaction(transaction_id)
        return ERPTransactionResponse(
            transaction_id=transaction_id,
            request_id=tx["request_id"],
            status=verified["status"],
            erp_system=verified["erp_system"],
            shortage_quantity=tx["shortage_quantity"],
        )


procurement_service = ProcurementService()
