from datetime import datetime, timezone
from typing import Any, Optional
import uuid


class InMemoryRepository:
    """Thread-safe-enough MVP repository for local dev and pytest.
    Swap or extend with SQLAlchemy/Supabase client for production persistence.
    """

    def __init__(self) -> None:
        self.reset()

    def reset(self) -> None:
        self.requests: dict[str, dict[str, Any]] = {}
        self.approvals: dict[str, dict[str, dict[str, Any]]] = {}
        self.erp_transactions: dict[str, dict[str, Any]] = {}
        self.idempotency_index: dict[str, str] = {}
        self.audit_events: list[dict[str, Any]] = []

    def create_request(self, data: dict[str, Any]) -> dict[str, Any]:
        req_id = str(uuid.uuid4())
        record = {
            "id": req_id,
            **data,
            "created_at": datetime.now(timezone.utc),
        }
        self.requests[req_id] = record
        self.approvals[req_id] = {}
        return record

    def get_request(self, req_id: str) -> Optional[dict[str, Any]]:
        return self.requests.get(req_id)

    def list_requests(self) -> list[dict[str, Any]]:
        return list(self.requests.values())

    def update_request_status(self, req_id: str, status: str) -> None:
        if req_id in self.requests:
            self.requests[req_id]["status"] = status

    def set_approval(self, req_id: str, approval_type: str, data: dict[str, Any]) -> None:
        self.approvals.setdefault(req_id, {})[approval_type] = data

    def get_approvals(self, req_id: str) -> dict[str, dict[str, Any]]:
        return self.approvals.get(req_id, {})

    def get_transaction_by_idempotency(self, key: str) -> Optional[dict[str, Any]]:
        tx_id = self.idempotency_index.get(key)
        return self.erp_transactions.get(tx_id) if tx_id else None

    def save_transaction(self, idempotency_key: str, tx: dict[str, Any]) -> None:
        tx_id = tx["transaction_id"]
        self.erp_transactions[tx_id] = tx
        self.idempotency_index[idempotency_key] = tx_id

    def get_transaction(self, tx_id: str) -> Optional[dict[str, Any]]:
        return self.erp_transactions.get(tx_id)

    def add_audit_event(
        self, actor_id: str, action: str, entity_type: str, entity_id: str, details: dict[str, Any]
    ) -> dict[str, Any]:
        event = {
            "id": str(uuid.uuid4()),
            "actor_id": actor_id,
            "action": action,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "details": details,
            "created_at": datetime.now(timezone.utc),
        }
        self.audit_events.append(event)
        return event

    def list_audit_events(self) -> list[dict[str, Any]]:
        return list(self.audit_events)


repo = InMemoryRepository()
