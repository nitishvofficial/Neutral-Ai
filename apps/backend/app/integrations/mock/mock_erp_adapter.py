from typing import Any
import uuid

from app.integrations.erp_adapter import ERPAdapter


class MockERPAdapter(ERPAdapter):
    """Simulated SAP ERP adapter for MVP."""

    MATERIALS = {
        "MAT-LAPTOP-001": {"name": "Business Laptop", "unit": "EA", "standard_price": 1150.0},
    }

    INVENTORY = {
        "MAT-LAPTOP-001": {"available_quantity": 20, "warehouse": "WH-CENTRAL-01"},
    }

    SUPPLIERS = {
        "SUP-DELL-01": {"name": "Dell Enterprise", "rating": 4.8},
        "SUP-LENOVO-01": {"name": "Lenovo Direct", "rating": 4.6},
    }

    def lookup_material(self, material_code: str) -> dict[str, Any]:
        return self.MATERIALS.get(
            material_code,
            {"name": "Generic Item", "unit": "EA", "standard_price": 100.0},
        )

    def lookup_inventory(self, material_code: str) -> dict[str, Any]:
        return self.INVENTORY.get(
            material_code,
            {"available_quantity": 0, "warehouse": "WH-CENTRAL-01"},
        )

    def lookup_supplier(self, supplier_id: str) -> dict[str, Any]:
        return self.SUPPLIERS.get(
            supplier_id,
            {"name": "Unknown Supplier", "rating": 0.0},
        )

    def create_purchase_requisition(
        self, request_id: str, material_code: str, quantity: int, supplier_id: str, simulate_failure: bool = False
    ) -> dict[str, Any]:
        if simulate_failure:
            raise RuntimeError("Simulated SAP BAPI_PR_CREATE connection timeout")

        tx_id = f"SAP-PR-{uuid.uuid4().hex[:8].upper()}"
        return {
            "transaction_id": tx_id,
            "request_id": request_id,
            "material_code": material_code,
            "shortage_quantity": quantity,
            "supplier_id": supplier_id,
            "erp_system": "MOCK_SAP",
            "status": "CREATED",
        }

    def verify_transaction(self, transaction_id: str) -> dict[str, Any]:
        return {
            "transaction_id": transaction_id,
            "erp_system": "MOCK_SAP",
            "status": "VERIFIED",
        }


mock_erp = MockERPAdapter()
