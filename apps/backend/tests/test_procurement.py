import pytest
from fastapi.testclient import TestClient

from app.db.repository import repo
from app.main import app

client = TestClient(app)

EMP_HEADERS = {"Authorization": "Bearer dev-employee-token"}
FIN_HEADERS = {"Authorization": "Bearer dev-finance-token"}
MGT_HEADERS = {"Authorization": "Bearer dev-management-token"}


@pytest.fixture(autouse=True)
def clean_repo():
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


def test_laptop_shortage_and_full_approval_workflow():
    # 1. Employee requests 100 business laptops; mock ERP has 20 -> shortage 80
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

    # 2. Cannot create PR before both approvals
    pr_early = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id},
        headers=EMP_HEADERS,
    )
    assert pr_early.status_code == 400

    # 3. Employee cannot approve finance
    forbidden = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "APPROVED"},
        headers=EMP_HEADERS,
    )
    assert forbidden.status_code == 403

    # 4. Finance & Management approve
    fin_res = client.post(
        "/api/v1/approvals/finance",
        json={"request_id": req_id, "decision": "APPROVED", "comments": "Budget OK"},
        headers=FIN_HEADERS,
    )
    assert fin_res.status_code == 200
    assert fin_res.json()["request_status"] == "FINANCE_APPROVED"

    mgt_res = client.post(
        "/api/v1/approvals/management",
        json={"request_id": req_id, "decision": "APPROVED", "comments": "Approved"},
        headers=MGT_HEADERS,
    )
    assert mgt_res.status_code == 200
    assert mgt_res.json()["request_status"] == "APPROVED"

    # 5. Create PR with idempotency
    pr_res = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id, "supplier_id": "SUP-DELL-01"},
        headers={**EMP_HEADERS, "Idempotency-Key": f"idem-{req_id}"},
    )
    assert pr_res.status_code == 201
    tx_id = pr_res.json()["transaction_id"]
    assert pr_res.json()["shortage_quantity"] == 80
    assert pr_res.json()["idempotent_replay"] is False

    # Replay returns same transaction_id
    pr_replay = client.post(
        "/api/v1/erp/purchase-requisition",
        json={"request_id": req_id, "supplier_id": "SUP-DELL-01"},
        headers={**EMP_HEADERS, "Idempotency-Key": f"idem-{req_id}"},
    )
    assert pr_replay.json()["transaction_id"] == tx_id
    assert pr_replay.json()["idempotent_replay"] is True

    # 6. Verify transaction & audit events
    verify = client.get(f"/api/v1/erp/transactions/{tx_id}", headers=EMP_HEADERS)
    assert verify.status_code == 200
    assert verify.json()["status"] == "VERIFIED"

    audit = client.get("/api/v1/audit/events", headers=EMP_HEADERS)
    assert audit.status_code == 200
    assert len(audit.json()) >= 4
