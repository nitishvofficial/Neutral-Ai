from pathlib import Path
from typing import Optional
from fastapi import HTTPException, status

from app.ai.supplier_analysis import compare_supplier_quotes, load_supplier_quotes
from app.rag.pipeline import RAGPolicyService
from app.rag.settings import RAGConfigurationError, RAGDatabaseError, RAGProviderError
from app.schemas.procurement import (
    KnowledgeQueryResponse,
    QuoteCompareResponse,
    SupplierQuote,
)

_QUOTES_PATH = Path(__file__).resolve().parents[4] / "data" / "quotations" / "supplier_quotes.json"


class AIServiceBoundary:
    """Service boundary for Member 3's AI/RAG and deterministic supplier analysis.
    AI responses are advisory only and never directly approve or select purchases.
    """

    def __init__(self) -> None:
        self._rag_service: Optional[RAGPolicyService] = None

    def _get_rag_service(self) -> RAGPolicyService:
        if self._rag_service is None:
            self._rag_service = RAGPolicyService()
        return self._rag_service

    def query_policy(self, query: str) -> KnowledgeQueryResponse:
        try:
            result = self._get_rag_service().query_policy(query)
            return KnowledgeQueryResponse(**result)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc
        except RAGConfigurationError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"RAG service is not configured: {exc}",
            ) from exc
        except (RAGProviderError, RAGDatabaseError) as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"RAG service unavailable: {exc}",
            ) from exc

    def compare_quotes(
        self, request_id: str, material_code: str, quantity: int
    ) -> QuoteCompareResponse:
        _, quotations = load_supplier_quotes(_QUOTES_PATH)
        analysis = compare_supplier_quotes(quantity, quotations)

        quotes = [
            SupplierQuote(
                supplier_id=f"SUP-{idx + 1:02d}",
                supplier=item["supplier"],
                unit_price=float(item["unit_price"]),
                total_price=float(item["total_price"]),
                currency=item["currency"],
                warranty_years=float(item["warranty_years"]),
                delivery_time_days=int(item["delivery_days"]),
            )
            for idx, item in enumerate(analysis["comparisons"])
        ]

        return QuoteCompareResponse(
            request_id=request_id,
            currency=analysis["currency"],
            quantity=analysis["quantity"],
            quotes=quotes,
            comparison_highlights=analysis["highlights"],
            human_selection_required=True,
        )


ai_service = AIServiceBoundary()
