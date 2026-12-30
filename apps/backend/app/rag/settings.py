"""Environment-backed configuration and secret-safe exceptions for Phase 3 RAG.

Reads configuration strictly from environment variables (never hardcoded keys
or silent fallback model identifiers). Mirrors the field names proposed for
Member 2's ``apps/backend/app/core/config.py`` and ``apps/backend/.env.example``.
"""

from __future__ import annotations

from dataclasses import dataclass
import math
import os
import re
from typing import Mapping

DEFAULT_EMBEDDING_DIMENSIONS = 768
DEFAULT_TOP_K = 5
DEFAULT_SIMILARITY_THRESHOLD = 0.45
DEFAULT_TIMEOUT_SECONDS = 30.0

_DSN_CREDENTIAL_RE = re.compile(r"(postgres(?:ql)?://[^:\s/]+:)[^@\s]+(@)", re.IGNORECASE)
_BEARER_RE = re.compile(r"(Bearer\s+)[A-Za-z0-9._\-]+", re.IGNORECASE)
_GOOGLE_KEY_RE = re.compile(r"AIza[0-9A-Za-z_\-]{20,}")


class RAGError(Exception):
    """Base error for RAG failures with sanitized, client-safe messages."""


class RAGConfigurationError(RAGError):
    """Raised when required RAG configuration or environment variables are invalid."""


class RAGProviderError(RAGError):
    """Raised when an external AI provider (Gemini) call fails or times out."""


class RAGDatabaseError(RAGError):
    """Raised when a PostgreSQL/pgvector operation fails."""


def redact_secrets(message: str, known_secrets: tuple[str, ...] = ()) -> str:
    """Redact API keys, bearer tokens, and PostgreSQL passwords from error text."""
    sanitized = str(message)
    for secret in known_secrets:
        if secret and len(secret) >= 4:
            sanitized = sanitized.replace(secret, "[REDACTED]")
    sanitized = _DSN_CREDENTIAL_RE.sub(r"\1[REDACTED]\2", sanitized)
    sanitized = _BEARER_RE.sub(r"\1[REDACTED]", sanitized)
    sanitized = _GOOGLE_KEY_RE.sub("[REDACTED]", sanitized)
    return sanitized


def _parse_positive_int(raw: str | None, name: str, default: int) -> int:
    if raw is None or not raw.strip():
        return default
    try:
        value = int(raw.strip())
    except ValueError as exc:
        raise RAGConfigurationError(f"{name} must be a positive integer.") from exc
    if value <= 0:
        raise RAGConfigurationError(f"{name} must be a positive integer.")
    return value


def _parse_similarity_threshold(raw: str | None, default: float) -> float:
    if raw is None or not raw.strip():
        return default
    try:
        value = float(raw.strip())
    except ValueError as exc:
        raise RAGConfigurationError(
            "RAG_SIMILARITY_THRESHOLD must be a finite number between -1.0 and 1.0."
        ) from exc
    if not math.isfinite(value) or value < -1.0 or value > 1.0:
        raise RAGConfigurationError(
            "RAG_SIMILARITY_THRESHOLD must be a finite number between -1.0 and 1.0."
        )
    return value


def _parse_positive_float(raw: str | None, name: str, default: float) -> float:
    if raw is None or not raw.strip():
        return default
    try:
        value = float(raw.strip())
    except ValueError as exc:
        raise RAGConfigurationError(f"{name} must be a positive finite number.") from exc
    if not math.isfinite(value) or value <= 0:
        raise RAGConfigurationError(f"{name} must be a positive finite number.")
    return value


@dataclass(frozen=True)
class RAGSettings:
    """Validated runtime configuration for the RAG pipeline.

    Secrets (``gemini_api_key``, ``database_url``) are excluded from ``repr``.
    """

    gemini_api_key: str = ""
    gemini_embedding_model: str = ""
    gemini_embedding_dimensions: int = DEFAULT_EMBEDDING_DIMENSIONS
    gemini_generation_model: str = ""
    database_url: str = ""
    rag_top_k: int = DEFAULT_TOP_K
    rag_similarity_threshold: float = DEFAULT_SIMILARITY_THRESHOLD
    rag_timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS

    def __repr__(self) -> str:
        return (
            "RAGSettings("
            f"gemini_api_key={'***' if self.gemini_api_key else '<unset>'}, "
            f"gemini_embedding_model={self.gemini_embedding_model!r}, "
            f"gemini_embedding_dimensions={self.gemini_embedding_dimensions}, "
            f"gemini_generation_model={self.gemini_generation_model!r}, "
            f"database_url={'***' if self.database_url else '<unset>'}, "
            f"rag_top_k={self.rag_top_k}, "
            f"rag_similarity_threshold={self.rag_similarity_threshold}, "
            f"rag_timeout_seconds={self.rag_timeout_seconds})"
        )

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> RAGSettings:
        """Load RAG settings from ``env`` (defaults to ``os.environ``)."""
        source = os.environ if env is None else env

        dimensions = _parse_positive_int(
            source.get("GEMINI_EMBEDDING_DIMENSIONS"),
            "GEMINI_EMBEDDING_DIMENSIONS",
            DEFAULT_EMBEDDING_DIMENSIONS,
        )
        if dimensions != DEFAULT_EMBEDDING_DIMENSIONS:
            raise RAGConfigurationError(
                f"GEMINI_EMBEDDING_DIMENSIONS must be {DEFAULT_EMBEDDING_DIMENSIONS} "
                "to match public.policy_chunks.embedding VECTOR(768)."
            )

        return cls(
            gemini_api_key=source.get("GEMINI_API_KEY", "").strip(),
            gemini_embedding_model=source.get("GEMINI_EMBEDDING_MODEL", "").strip(),
            gemini_embedding_dimensions=dimensions,
            gemini_generation_model=source.get("GEMINI_GENERATION_MODEL", "").strip(),
            database_url=source.get("DATABASE_URL", "").strip(),
            rag_top_k=_parse_positive_int(
                source.get("RAG_TOP_K"), "RAG_TOP_K", DEFAULT_TOP_K
            ),
            rag_similarity_threshold=_parse_similarity_threshold(
                source.get("RAG_SIMILARITY_THRESHOLD"), DEFAULT_SIMILARITY_THRESHOLD
            ),
            rag_timeout_seconds=_parse_positive_float(
                source.get("RAG_TIMEOUT_SECONDS"),
                "RAG_TIMEOUT_SECONDS",
                DEFAULT_TIMEOUT_SECONDS,
            ),
        )

    def require_embedding_config(self) -> None:
        """Ensure Gemini API key, embedding model ID, and 768 dimensions are set."""
        missing: list[str] = []
        if not self.gemini_api_key:
            missing.append("GEMINI_API_KEY")
        if not self.gemini_embedding_model:
            missing.append("GEMINI_EMBEDDING_MODEL")
        if missing:
            raise RAGConfigurationError(
                f"Missing required embedding configuration: {', '.join(missing)}."
            )
        if self.gemini_embedding_dimensions != DEFAULT_EMBEDDING_DIMENSIONS:
            raise RAGConfigurationError(
                f"GEMINI_EMBEDDING_DIMENSIONS must be {DEFAULT_EMBEDDING_DIMENSIONS}."
            )

    def require_generation_config(self) -> None:
        """Ensure Gemini API key and generation model ID are set."""
        missing: list[str] = []
        if not self.gemini_api_key:
            missing.append("GEMINI_API_KEY")
        if not self.gemini_generation_model:
            missing.append("GEMINI_GENERATION_MODEL")
        if missing:
            raise RAGConfigurationError(
                f"Missing required generation configuration: {', '.join(missing)}."
            )

    def require_database_config(self) -> None:
        """Ensure PostgreSQL connection string is set."""
        if not self.database_url:
            raise RAGConfigurationError(
                "Missing required database configuration: DATABASE_URL."
            )
