from app.schemas.procurement import (
    KnowledgeQueryResponse,
    QuoteCompareResponse,
    SupplierQuote,
)


class AIServiceBoundary:
    """Service boundary for Member 3's AI/RAG implementation.
    AI responses are advisory only and never directly approve purchases.
    """

    def query_policy(self, query: str) -> KnowledgeQueryResponse:
        return KnowledgeQueryResponse(
            answer=(
                f"Policy guidance for '{query}': Purchases exceeding available inventory "
                "require both Finance and Management approval before SAP PR creation."
            ),
            citations=["procurement-policy-v1.pdf#section-3.2"],
            source="ai-rag-service",
        )

    def compare_quotes(self, request_id: str, material_code: str, quantity: int) -> QuoteCompareResponse:
        quotes = [
            SupplierQuote(
                supplier_id="SUP-DELL-01",
                supplier="Dell Enterprise",
                unit_price=1150.0,
                lead_time_days=5,
                score=0.94,
            ),
            SupplierQuote(
                supplier_id="SUP-LENOVO-01",
                supplier="Lenovo Direct",
                unit_price=1180.0,
                lead_time_days=7,
                score=0.89,
            ),
        ]
        return QuoteCompareResponse(
            request_id=request_id,
            recommended_supplier="Dell Enterprise",
            quotes=quotes,
        )


ai_service = AIServiceBoundary()
