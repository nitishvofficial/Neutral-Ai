"""Parameterized PostgreSQL pgvector cosine-similarity retriever."""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
import json
import math
from typing import Any

from .settings import (
    DEFAULT_EMBEDDING_DIMENSIONS,
    DEFAULT_SIMILARITY_THRESHOLD,
    DEFAULT_TOP_K,
    RAGDatabaseError,
    RAGSettings,
    redact_secrets,
)
from .vector_store import connect_postgres, format_pgvector_literal

RETRIEVE_POLICY_CHUNKS_SQL = """
SELECT
    chunk_id,
    document_id,
    document_name,
    chunk_index,
    section,
    content,
    source_path,
    metadata,
    1 - (embedding <=> %s::vector) AS similarity
FROM public.policy_chunks
WHERE 1 - (embedding <=> %s::vector) >= %s
ORDER BY embedding <=> %s::vector ASC, chunk_id ASC
LIMIT %s
""".strip()


@dataclass(frozen=True)
class RetrievedChunk:
    """Single retrieved policy chunk with cosine similarity score."""

    chunk_id: str
    document_id: str
    document_name: str
    chunk_index: int
    section: str
    content: str
    source_path: str
    metadata: dict[str, Any]
    similarity: float

    def to_dict(self) -> dict[str, Any]:
        """Serialize retrieved chunk to a plain dictionary."""
        return {
            "chunk_id": self.chunk_id,
            "document_id": self.document_id,
            "document_name": self.document_name,
            "chunk_index": self.chunk_index,
            "section": self.section,
            "content": self.content,
            "source_path": self.source_path,
            "metadata": dict(self.metadata),
            "similarity": self.similarity,
        }


def _validate_retrieval_params(top_k: int, similarity_threshold: float) -> None:
    if isinstance(top_k, bool) or not isinstance(top_k, int) or top_k <= 0:
        raise ValueError("top_k must be a positive integer.")
    if (
        isinstance(similarity_threshold, bool)
        or not isinstance(similarity_threshold, (int, float))
        or not math.isfinite(similarity_threshold)
        or similarity_threshold < -1.0
        or similarity_threshold > 1.0
    ):
        raise ValueError(
            "similarity_threshold must be a finite number between -1.0 and 1.0."
        )


def _parse_metadata(raw: Any) -> dict[str, Any]:
    if isinstance(raw, dict):
        return dict(raw)
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, dict) else {}
        except ValueError:
            return {}
    return {}


class PgVectorRetriever:
    """Retrieves top-k policy chunks from ``public.policy_chunks`` via ``<=>``."""

    def __init__(
        self,
        settings: RAGSettings | None = None,
        *,
        connection_factory: Callable[[], Any] | None = None,
        expected_dimensions: int = DEFAULT_EMBEDDING_DIMENSIONS,
    ) -> None:
        self.settings = settings if settings is not None else RAGSettings.from_env()
        self._connection_factory = connection_factory
        self.expected_dimensions = expected_dimensions

    def retrieve(
        self,
        query_embedding: Sequence[float],
        *,
        top_k: int | None = None,
        similarity_threshold: float | None = None,
    ) -> list[RetrievedChunk]:
        """Return policy chunks ordered by descending cosine similarity.

        Uses strictly parameterized SQL with ``<=>`` cosine distance and also
        enforces threshold, ordering, and ``top_k`` defensively on returned rows.
        """
        effective_top_k = self.settings.rag_top_k if top_k is None else top_k
        effective_threshold = (
            self.settings.rag_similarity_threshold
            if similarity_threshold is None
            else similarity_threshold
        )
        _validate_retrieval_params(effective_top_k, effective_threshold)

        vector_literal = format_pgvector_literal(
            query_embedding, expected_dimensions=self.expected_dimensions
        )
        params = (
            vector_literal,
            vector_literal,
            float(effective_threshold),
            vector_literal,
            effective_top_k,
        )

        if self._connection_factory is not None:
            conn = self._connection_factory()
        else:
            self.settings.require_database_config()
            conn = connect_postgres(
                self.settings.database_url,
                timeout_seconds=self.settings.rag_timeout_seconds,
            )

        try:
            with conn.cursor() as cursor:
                cursor.execute(RETRIEVE_POLICY_CHUNKS_SQL, params)
                rows = cursor.fetchall()
        except Exception as exc:
            safe = redact_secrets(
                f"Policy chunk retrieval failed ({type(exc).__name__}): {exc}",
                known_secrets=(self.settings.database_url,),
            )
            raise RAGDatabaseError(safe) from exc
        finally:
            close_fn = getattr(conn, "close", None)
            if callable(close_fn):
                close_fn()

        results: list[RetrievedChunk] = []
        for row in rows:
            if len(row) != 9:
                raise RAGDatabaseError(
                    "Unexpected column count returned from policy_chunks retrieval."
                )
            (
                chunk_id,
                document_id,
                document_name,
                chunk_index,
                section,
                content,
                source_path,
                raw_metadata,
                raw_similarity,
            ) = row
            similarity = float(raw_similarity)
            if not math.isfinite(similarity) or similarity < effective_threshold:
                continue
            results.append(
                RetrievedChunk(
                    chunk_id=str(chunk_id),
                    document_id=str(document_id),
                    document_name=str(document_name),
                    chunk_index=int(chunk_index),
                    section=str(section),
                    content=str(content),
                    source_path=str(source_path),
                    metadata=_parse_metadata(raw_metadata),
                    similarity=similarity,
                )
            )

        results.sort(key=lambda item: (-item.similarity, item.chunk_id))
        return results[:effective_top_k]


def retrieve_policy_chunks(
    query_embedding: Sequence[float],
    *,
    settings: RAGSettings | None = None,
    connection_factory: Callable[[], Any] | None = None,
    top_k: int = DEFAULT_TOP_K,
    similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD,
) -> list[RetrievedChunk]:
    """Convenience wrapper around ``PgVectorRetriever.retrieve``."""
    retriever = PgVectorRetriever(
        settings=settings,
        connection_factory=connection_factory,
    )
    return retriever.retrieve(
        query_embedding,
        top_k=top_k,
        similarity_threshold=similarity_threshold,
    )
