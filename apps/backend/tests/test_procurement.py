from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.db.repository import repo
from app.main import app
from app.rag.settings import RAGProviderError
from app.services.ai_service import ai_service

client = TestClient(app)

EMP_HEADERS = {"Authorization": "Bearer dev-employee-token"}
FIN_HEADERS = {"Authorization": "Bearer dev-finance-token"}
MGT_HEADERS = {"Authorization": "Bearer dev-management-token"}


@pytest.fixture(autouse=True)
def clean_repo_and_enable_dev_auth(monkeypatch):
    monkeypatch.setattr(settings, "allow_dev_auth_bypass", True)
    repo.reset()
    yield
    repo.reset()


def test_health_and_me():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    me = client.get("/api/v1/me", headers=EMP_HEADERS)
    assert me.status_code == 200
    assert me.json()["role"] == "employee"

    unauth = client.get("/api/v1/me")
    assert unauth.status_code == 401


def test_laptop_shortage_and_full_approval_workflow():
    req_res = client.post(
        "/api/v1/requests",
        json={
            "item_name": "Business Laptop",
            "material_code": "MAT-LAPTOP-001",
            "quantity": 100,
            "justification": "Q1 onboarding",
            "cost_center": "CC-ENG-01",
        },
        headers=EMP_HEADERS,
    )
    assert req_res.status_code == 201
    data = req_res.json()
    assert data["available_inventory"] == 20
    assert data["shortage_quantity"] == 80
    req_id = data["id"]

    # Cannot create PR before both approvals
    pr_early = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id},
        headers=EMP_HEADERS,
    )
    assert pr_early.status_code == 400

    # Employee cannot approve finance
    forbidden = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "APPROVED"},
        headers=EMP_HEADERS,
    )
    assert forbidden.status_code == 403

    # Finance & Management approve
    fin_res = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "APPROVED", "comments": "Budget OK"},
        headers=FIN_HEADERS,
    )
    assert fin_res.status_code == 200
    assert fin_res.json()["request_status"] == "FINANCE_APPROVED"

    # Duplicate finance approval rejected
    dup_fin = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "APPROVED"},
        headers=FIN_HEADERS,
    )
    assert dup_fin.status_code == 409

    mgt_res = client.post(
        "/api/v1/approvals/management",
        json={"request_id": req_id, "decision": "APPROVED", "comments": "Approved"},
        headers=MGT_HEADERS,
    )
    assert mgt_res.status_code == 200
    assert mgt_res.json()["request_status"] == "APPROVED"

    # Create PR with idempotency
    pr_res = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id, "supplier_id": "SUP-DELL-01"},
        headers={**EMP_HEADERS, "Idempotency-Key": f"idem-{req_id}"},
    )
    assert pr_res.status_code == 201
    tx_id = pr_res.json()["transaction_id"]
    assert pr_res.json()["shortage_quantity"] == 80
    assert pr_res.json()["idempotent_replay"] is False

    # Replay returns 200 OK and same transaction_id
    pr_replay = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id, "supplier_id": "SUP-DELL-01"},
        headers={**EMP_HEADERS, "Idempotency-Key": f"idem-{req_id}"},
    )
    assert pr_replay.status_code == 200
    assert pr_replay.json()["transaction_id"] == tx_id
    assert pr_replay.json()["idempotent_replay"] is True

    # Verify transaction & audit events (protected for finance/management/admin)
    verify = client.get(f"/api/v1/erp/transactions/{tx_id}", headers=EMP_HEADERS)
    assert verify.status_code == 200
    assert verify.json()["status"] == "VERIFIED"

    audit_forbidden = client.get("/api/v1/audit/events", headers=EMP_HEADERS)
    assert audit_forbidden.status_code == 403

    audit = client.get("/api/v1/audit/events", headers=FIN_HEADERS)
    assert audit.status_code == 200
    assert len(audit.json()) >= 4


def test_management_first_and_rejection_lock():
    req_res = client.post(
        "/api/v1/requests",
        json={"item_name": "Laptop", "material_code": "MAT-LAPTOP-001", "quantity": 50},
        headers=EMP_HEADERS,
    )
    req_id = req_res.json()["id"]

    # Management approves first
    mgt_res = client.post(
        "/api/v1/approvals/management",
        json={"request_id": req_id, "decision": "APPROVED"},
        headers=MGT_HEADERS,
    )
    assert mgt_res.status_code == 200
    assert mgt_res.json()["request_status"] == "MANAGEMENT_APPROVED"

    # Finance rejects -> locks request
    fin_rej = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "REJECTED", "comments": "No budget"},
        headers=FIN_HEADERS,
    )
    assert fin_rej.status_code == 200
    assert fin_rej.json()["request_status"] == "REJECTED"


def test_rag_query_and_supplier_comparison(monkeypatch):
    mock_rag = MagicMock()
    mock_rag.query_policy.return_value = {
        "answer": "Both Finance and Management approvals are required.",
        "citations": ["procurement_approval_policy.md#section-1"],
        "source": "ai-rag-service",
    }
    monkeypatch.setattr(ai_service, "_rag_service", mock_rag)

    rag_res = client.post(
        "/api/v1/knowledge/query",
        json={"query": "What approvals are required?"},
        headers=EMP_HEADERS,
    )
    assert rag_res.status_code == 200
    assert rag_res.json()["source"] == "ai-rag-service"
    assert len(rag_res.json()["citations"]) == 1

    # Provider failure -> 502
    mock_rag.query_policy.side_effect = RAGProviderError("Gemini timeout")
    fail_res = client.post(
        "/api/v1/knowledge/query",
        json={"query": "What approvals are required?"},
        headers=EMP_HEADERS,
    )
    assert fail_res.status_code == 502

    # Supplier comparison (deterministic, no auto-recommendation)
    cmp_res = client.post(
        "/api/v1/quotes/compare",
        json={"request_id": "req-123", "material_code": "MAT-LAPTOP-001", "quantity": 80},
        headers=EMP_HEADERS,
    )
    assert cmp_res.status_code == 200
    body = cmp_res.json()
    assert body["human_selection_required"] is True
    assert "recommended_supplier" not in body
    assert body["currency"] == "INR"
    assert len(body["quotes"]) == 3
