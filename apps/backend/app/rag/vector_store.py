"""Ingestion-to-Supabase pgvector storage service for policy chunks.

Reuses Phase 2 ``ingest_policy_documents`` and writes into Member 2's
``public.policy_chunks`` table (defined in ``002_pgvector_chunks.sql``) using
parameterized SQL upserts. Never runs automatically at FastAPI startup.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
import json
import logging
from pathlib import Path
from typing import Any

from .chunker import DEFAULT_CHUNK_OVERLAP, DEFAULT_CHUNK_SIZE
from .embedding_service import GeminiEmbeddingService, validate_embedding
from .ingestion import ingest_policy_documents
from .settings import (
    DEFAULT_EMBEDDING_DIMENSIONS,
    RAGConfigurationError,
    RAGDatabaseError,
    RAGSettings,
    redact_secrets,
)

logger = logging.getLogger(__name__)

# Matches UNIQUE (document_id, chunk_index) in 002_pgvector_chunks.sql so
# re-ingestion updates chunk_id, content, metadata, and embedding cleanly
# even when chunk content changes at the same document/index position.
UPSERT_POLICY_CHUNK_SQL = """
INSERT INTO public.policy_chunks (
    chunk_id,
    document_id,
    document_name,
    chunk_index,
    section,
    content,
    source_path,
    metadata,
    embedding
) VALUES (
    %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::vector
)
ON CONFLICT (document_id, chunk_index) DO UPDATE SET
    chunk_id = EXCLUDED.chunk_id,
    document_name = EXCLUDED.document_name,
    section = EXCLUDED.section,
    content = EXCLUDED.content,
    source_path = EXCLUDED.source_path,
    metadata = EXCLUDED.metadata,
    embedding = EXCLUDED.embedding
""".strip()

COUNT_POLICY_CHUNKS_SQL = "SELECT COUNT(*) FROM public.policy_chunks"

_REQUIRED_CHUNK_KEYS = (
    "chunk_id",
    "document_id",
    "document_name",
    "chunk_index",
    "section",
    "content",
    "source_path",
)


@dataclass(frozen=True)
class IngestionResult:
    """Summary counts from running policy ingestion into ``policy_chunks``."""

    discovered_documents: int
    generated_chunks: int
    embedded_chunks: int
    upserted_chunks: int
    failed_chunks: int
    chunk_ids: tuple[str, ...]
    dry_run: bool = False

    def to_dict(self) -> dict[str, Any]:
        """Serialize ingestion summary counts without secrets or full chunk text."""
        return {
            "discovered_documents": self.discovered_documents,
            "generated_chunks": self.generated_chunks,
            "embedded_chunks": self.embedded_chunks,
            "upserted_chunks": self.upserted_chunks,
            "failed_chunks": self.failed_chunks,
            "chunk_count": len(self.chunk_ids),
            "dry_run": self.dry_run,
        }


def format_pgvector_literal(
    embedding: Sequence[float],
    expected_dimensions: int = DEFAULT_EMBEDDING_DIMENSIONS,
) -> str:
    """Validate and format an embedding as a safe ``pgvector`` literal string."""
    validated = validate_embedding(
        embedding, expected_dimensions=expected_dimensions, normalize=False
    )
    return "[" + ",".join(repr(val) for val in validated) + "]"


def connect_postgres(database_url: str, timeout_seconds: float = 30.0) -> Any:
    """Open a PostgreSQL connection via ``psycopg`` without logging credentials."""
    if not database_url:
        raise RAGConfigurationError(
            "Missing required database configuration: DATABASE_URL."
        )
    try:
        import psycopg
    except ImportError as exc:
        raise RAGConfigurationError(
            "The 'psycopg[binary]' package is required for PostgreSQL access."
        ) from exc

    try:
        return psycopg.connect(
            database_url,
            connect_timeout=max(1, int(timeout_seconds)),
        )
    except Exception as exc:
        safe = redact_secrets(
            f"Database connection failed ({type(exc).__name__}): {exc}",
            known_secrets=(database_url,),
        )
        raise RAGDatabaseError(safe) from exc


def _validate_chunk_record(chunk: dict[str, Any]) -> None:
    missing = [key for key in _REQUIRED_CHUNK_KEYS if key not in chunk]
    if missing:
        raise ValueError(f"Chunk record is missing required field(s): {', '.join(missing)}.")


def upsert_policy_chunks(
    conn: Any,
    chunks: Sequence[dict[str, Any]],
    embeddings: Sequence[Sequence[float]],
    *,
    expected_dimensions: int = DEFAULT_EMBEDDING_DIMENSIONS,
    known_secrets: tuple[str, ...] = (),
) -> int:
    """Atomically upsert embedded chunks into ``public.policy_chunks``.

    Commits only if every chunk succeeds; rolls back on error so failed runs
    never leave partially indexed rows behind. Does not delete existing rows.
    """
    if len(chunks) != len(embeddings):
        raise ValueError("chunks length must match embeddings length.")
    if not chunks:
        return 0

    rows: list[tuple[Any, ...]] = []
    for chunk, embedding in zip(chunks, embeddings):
        _validate_chunk_record(chunk)
        vector_literal = format_pgvector_literal(
            embedding, expected_dimensions=expected_dimensions
        )
        metadata_json = json.dumps(chunk.get("metadata", {}), ensure_ascii=False)
        rows.append(
            (
                chunk["chunk_id"],
                chunk["document_id"],
                chunk["document_name"],
                chunk["chunk_index"],
                chunk["section"],
                chunk["content"],
                chunk["source_path"],
                metadata_json,
                vector_literal,
            )
        )

    try:
        with conn.cursor() as cursor:
            for row in rows:
                cursor.execute(UPSERT_POLICY_CHUNK_SQL, row)
        conn.commit()
    except Exception as exc:
        try:
            conn.rollback()
        except Exception:
            pass
        safe = redact_secrets(
            f"Policy chunk upsert failed ({type(exc).__name__}): {exc}",
            known_secrets=known_secrets,
        )
        raise RAGDatabaseError(safe) from exc

    return len(rows)


def count_policy_chunks(
    conn: Any,
    *,
    known_secrets: tuple[str, ...] = (),
) -> int:
    """Return the current row count in ``public.policy_chunks``."""
    try:
        with conn.cursor() as cursor:
            cursor.execute(COUNT_POLICY_CHUNKS_SQL)
            row = cursor.fetchone()
        return int(row[0]) if row else 0
    except Exception as exc:
        safe = redact_secrets(
            f"Failed to count policy chunks ({type(exc).__name__}): {exc}",
            known_secrets=known_secrets,
        )
        raise RAGDatabaseError(safe) from exc


def ingest_and_store_policies(
    directory_path: str | Path,
    *,
    settings: RAGSettings | None = None,
    embedding_service: GeminiEmbeddingService | None = None,
    connection_factory: Callable[[], Any] | None = None,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
    dry_run: bool = False,
) -> IngestionResult:
    """Run the full Phase 2 → Gemini Embedding 2 → Supabase ``pgvector`` pipeline.

    All chunks are embedded and validated before opening a DB write transaction,
    so an embedding failure aborts cleanly without marking any chunk as indexed.
    """
    chunks = ingest_policy_documents(
        directory_path,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )
    doc_names = sorted({chunk["document_name"] for chunk in chunks})
    chunk_ids = tuple(chunk["chunk_id"] for chunk in chunks)
    logger.info(
        "Prepared %d chunks from %d policy document(s): %s",
        len(chunks),
        len(doc_names),
        ", ".join(doc_names),
    )

    if dry_run or not chunks:
        return IngestionResult(
            discovered_documents=len(doc_names),
            generated_chunks=len(chunks),
            embedded_chunks=0,
            upserted_chunks=0,
            failed_chunks=0,
            chunk_ids=chunk_ids,
            dry_run=dry_run,
        )

    cfg = settings if settings is not None else RAGSettings.from_env()
    embedder = (
        embedding_service
        if embedding_service is not None
        else GeminiEmbeddingService(settings=cfg)
    )

    contents = [chunk["content"] for chunk in chunks]
    titles = [chunk["section"] for chunk in chunks]
    embeddings = embedder.embed_documents(contents, titles=titles)
    logger.info("Generated %d validated embeddings (%d dims).", len(embeddings), embedder.dimensions)

    known_secrets = (cfg.gemini_api_key, cfg.database_url)
    if connection_factory is not None:
        conn = connection_factory()
    else:
        cfg.require_database_config()
        conn = connect_postgres(
            cfg.database_url,
            timeout_seconds=cfg.rag_timeout_seconds,
        )

    try:
        upserted = upsert_policy_chunks(
            conn,
            chunks,
            embeddings,
            expected_dimensions=embedder.dimensions,
            known_secrets=known_secrets,
        )
    finally:
        close_fn = getattr(conn, "close", None)
        if callable(close_fn):
            close_fn()

    logger.info("Upserted %d policy chunk(s) into public.policy_chunks.", upserted)
    return IngestionResult(
        discovered_documents=len(doc_names),
        generated_chunks=len(chunks),
        embedded_chunks=len(embeddings),
        upserted_chunks=upserted,
        failed_chunks=0,
        chunk_ids=chunk_ids,
        dry_run=False,
    )
