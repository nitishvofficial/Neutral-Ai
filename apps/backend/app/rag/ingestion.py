"""Orchestration layer for procurement policy RAG document ingestion.

Produces structured, deterministic chunks ready for downstream embedding
(planned: Gemini Embedding 2, 768 dimensions) and vector indexing
(planned: Supabase pgvector). Does not call external APIs or databases.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from .chunker import DEFAULT_CHUNK_OVERLAP, DEFAULT_CHUNK_SIZE, chunk_document
from .document_loader import discover_policy_files, load_markdown_document


def ingest_policy_documents(
    directory_path: str | Path,
    *,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[dict[str, Any]]:
    """Discover, load, parse, chunk, and annotate policy Markdown documents.

    Pipeline steps:
        1. Discover ``.md`` files sorted deterministically under ``directory_path``.
        2. Load each file as strict UTF-8 and validate non-empty content.
        3. Extract Markdown sections preserving full heading hierarchy.
        4. Split sections into bounded, sentence-aware chunks with overlap.
        5. Attach deterministic identifiers and section/source metadata.
        6. Filter out any empty or duplicate chunks (by ``chunk_id``).

    Args:
        directory_path: Directory containing Markdown procurement policies.
        chunk_size: Maximum character length per chunk (default: 800).
        chunk_overlap: Target overlap characters between consecutive chunks
            (default: 120).

    Returns:
        Ordered list of chunk dictionaries, each containing:
        ``document_id``, ``document_name``, ``chunk_id``, ``chunk_index``,
        ``section``, ``content``, ``source_path``, and ``metadata``.

    Raises:
        FileNotFoundError: If ``directory_path`` does not exist.
        NotADirectoryError: If ``directory_path`` is not a directory.
        ValueError: If chunk parameters are invalid, or a discovered file is
            empty or contains invalid UTF-8 encoding.
        OSError: If a discovered file cannot be read.
    """
    policy_files = discover_policy_files(directory_path)
    all_chunks: list[dict[str, Any]] = []
    seen_chunk_ids: set[str] = set()

    for file_path in policy_files:
        document = load_markdown_document(
            file_path,
            base_dir=directory_path,
            display_root=directory_path,
        )
        chunks = chunk_document(
            document,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        for chunk in chunks:
            if not chunk["content"].strip():
                continue
            chunk_id = chunk["chunk_id"]
            if chunk_id in seen_chunk_ids:
                continue
            seen_chunk_ids.add(chunk_id)
            all_chunks.append(chunk)

    return all_chunks
