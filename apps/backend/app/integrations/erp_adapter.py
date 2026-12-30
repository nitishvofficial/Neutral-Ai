from abc import ABC, abstractmethod
from typing import Any


class ERPAdapter(ABC):
    @abstractmethod
    def lookup_material(self, material_code: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def lookup_inventory(self, material_code: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def lookup_supplier(self, supplier_id: str) -> dict[str, Any]:
        pass

    @abstractmethod
    def create_purchase_requisition(
        self, request_id: str, material_code: str, quantity: int, supplier_id: str, simulate_failure: bool = False
    ) -> dict[str, Any]:
        pass

    @abstractmethod
    def verify_transaction(self, transaction_id: str) -> dict[str, Any]:
        pass
