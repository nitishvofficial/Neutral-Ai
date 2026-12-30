"""CLI entrypoint for ingesting procurement policies into Supabase pgvector.

Usage (from ``apps/backend/``):
    python -m app.rag.ingest_policies --policies-dir ../../data/policies --dry-run
    python -m app.rag.ingest_policies --policies-dir ../../data/policies

Does not run automatically during FastAPI startup.
"""

from __future__ import annotations

import argparse
from collections.abc import Sequence
import json
import logging

from .chunker import DEFAULT_CHUNK_OVERLAP, DEFAULT_CHUNK_SIZE
from .vector_store import ingest_and_store_policies


def main(argv: Sequence[str] | None = None) -> int:
    """Parse CLI arguments and run policy ingestion (or dry-run preview)."""
    logging.basicConfig(
        level=logging.INFO,
        format="%(levelname)s %(name)s: %(message)s",
    )
    parser = argparse.ArgumentParser(
        description="Ingest procurement policy Markdown files into Supabase pgvector."
    )
    parser.add_argument(
        "--policies-dir",
        required=True,
        help="Directory containing Markdown policy files (e.g., ../../data/policies).",
    )
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=DEFAULT_CHUNK_SIZE,
        help=f"Maximum characters per chunk (default: {DEFAULT_CHUNK_SIZE}).",
    )
    parser.add_argument(
        "--chunk-overlap",
        type=int,
        default=DEFAULT_CHUNK_OVERLAP,
        help=f"Target overlap characters between chunks (default: {DEFAULT_CHUNK_OVERLAP}).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Discover and chunk policies without calling Gemini or PostgreSQL.",
    )
    args = parser.parse_args(argv)

    result = ingest_and_store_policies(
        args.policies_dir,
        chunk_size=args.chunk_size,
        chunk_overlap=args.chunk_overlap,
        dry_run=args.dry_run,
    )
    print(json.dumps(result.to_dict(), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
