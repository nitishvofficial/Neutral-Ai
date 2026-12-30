"""End-to-end RAG query service compatible with Member 2's AIServiceBoundary."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from .answer_generator import (
    ACTION_REFUSAL_MESSAGE,
    ABSTAIN_MESSAGE,
    CitationDetail,
    GeminiAnswerGenerator,
    is_action_or_override_request,
)
from .embedding_service import GeminiEmbeddingService
from .retriever import PgVectorRetriever
from .settings import RAGSettings

RAG_SOURCE_LABEL = "ai-rag-service"


@dataclass(frozen=True)
class RAGQueryResult:
    """Rich result returned by ``RAGPolicyService.query_policy_detailed``."""

    answer: str
    citations: tuple[str, ...]
    source: str
    citation_details: tuple[CitationDetail, ...]
    abstained: bool
    refused_action: bool
    retrieved_count: int

    def to_knowledge_response_dict(self) -> dict[str, Any]:
        """Return exact ``KnowledgeQueryResponse`` fields expected by Member 2."""
        return {
            "answer": self.answer,
            "citations": list(self.citations),
            "source": self.source,
        }


class RAGPolicyService:
    """Orchestrates query embedding, pgvector retrieval, grounding, and citations.

    Flow:
        query -> action/override gate -> query embedding (768 dims) ->
        pgvector cosine retrieval -> relevance threshold -> grounded Gemini
        generation -> verified citation formatting -> KnowledgeQueryResponse dict.
    """

    def __init__(
        self,
        settings: RAGSettings | None = None,
        *,
        embedding_service: GeminiEmbeddingService | None = None,
        retriever: PgVectorRetriever | None = None,
        answer_generator: GeminiAnswerGenerator | None = None,
    ) -> None:
        self.settings = settings if settings is not None else RAGSettings.from_env()
        self._embedding_service = embedding_service
        self._retriever = retriever
        self._answer_generator = answer_generator

    def _get_embedding_service(self) -> GeminiEmbeddingService:
        if self._embedding_service is None:
            self._embedding_service = GeminiEmbeddingService(settings=self.settings)
        return self._embedding_service

    def _get_retriever(self) -> PgVectorRetriever:
        if self._retriever is None:
            self._retriever = PgVectorRetriever(settings=self.settings)
        return self._retriever

    def _get_answer_generator(self) -> GeminiAnswerGenerator:
        if self._answer_generator is None:
            self._answer_generator = GeminiAnswerGenerator(settings=self.settings)
        return self._answer_generator

    def query_policy_detailed(self, query: str) -> RAGQueryResult:
        """Execute the full RAG pipeline and return structured result metadata."""
        clean_query = query.strip() if isinstance(query, str) else ""
        if not clean_query:
            raise ValueError("Query must not be empty.")

        # Block approval/override attempts deterministically without calling
        # Gemini embeddings, PostgreSQL, or the generation model.
        if is_action_or_override_request(clean_query):
            return RAGQueryResult(
                answer=ACTION_REFUSAL_MESSAGE,
                citations=(),
                source=RAG_SOURCE_LABEL,
                citation_details=(),
                abstained=True,
                refused_action=True,
                retrieved_count=0,
            )

        embedder = self._get_embedding_service()
        retriever = self._get_retriever()

        query_vector = embedder.embed_query(clean_query)
        chunks = retriever.retrieve(
            query_vector,
            top_k=self.settings.rag_top_k,
            similarity_threshold=self.settings.rag_similarity_threshold,
        )

        # Deterministic relevance abstention before calling the LLM.
        if not chunks:
            return RAGQueryResult(
                answer=ABSTAIN_MESSAGE,
                citations=(),
                source=RAG_SOURCE_LABEL,
                citation_details=(),
                abstained=True,
                refused_action=False,
                retrieved_count=0,
            )

        generator = self._get_answer_generator()
        generated = generator.generate_answer(clean_query, chunks)
        return RAGQueryResult(
            answer=generated.answer,
            citations=generated.citations,
            source=RAG_SOURCE_LABEL,
            citation_details=generated.citation_details,
            abstained=generated.abstained,
            refused_action=generated.refused_action,
            retrieved_count=len(chunks),
        )

    def query_policy(self, query: str) -> dict[str, Any]:
        """Return a dict matching Member 2's ``KnowledgeQueryResponse`` schema."""
        return self.query_policy_detailed(query).to_knowledge_response_dict()
