"""Gemini Embedding 2 service with strict 768-dimension validation.

Uses Google's official ``google-genai`` SDK (lazy-imported so unit tests run
without network access or installed SDKs). Uses the exact same configured model
and output dimensionality for both document and query embeddings.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
import math
import time
from typing import Any

from .settings import (
    DEFAULT_EMBEDDING_DIMENSIONS,
    RAGConfigurationError,
    RAGProviderError,
    RAGSettings,
    redact_secrets,
)

_TRANSIENT_STATUS_CODES = {429, 500, 502, 503, 504}
_TRANSIENT_KEYWORDS = (
    "timeout",
    "timed out",
    "rate limit",
    "resource exhausted",
    "temporarily unavailable",
    "connection reset",
    "429",
    "503",
    "504",
)


def validate_embedding(
    values: Any,
    expected_dimensions: int = DEFAULT_EMBEDDING_DIMENSIONS,
    *,
    normalize: bool = True,
) -> list[float]:
    """Validate embedding length, numeric types, finiteness, and non-zero norm.

    Optionally L2-normalizes truncated Matryoshka vectors so cosine distance
    (``<=>``) remains accurate in PostgreSQL ``pgvector``.
    """
    if isinstance(values, (str, bytes, bytearray)) or not isinstance(values, Sequence):
        raise RAGProviderError("Embedding provider returned a non-sequence vector.")
    if len(values) != expected_dimensions:
        raise RAGProviderError(
            f"Expected {expected_dimensions}-dimensional embedding, "
            f"received {len(values)} dimensions."
        )

    floats: list[float] = []
    squared_sum = 0.0
    for item in values:
        if isinstance(item, bool) or not isinstance(item, (int, float)):
            raise RAGProviderError("Embedding vector contains a non-numeric value.")
        num = float(item)
        if not math.isfinite(num):
            raise RAGProviderError(
                "Embedding vector contains a non-finite value (NaN or Infinity)."
            )
        floats.append(num)
        squared_sum += num * num

    norm = math.sqrt(squared_sum)
    if norm <= 0.0 or not math.isfinite(norm):
        raise RAGProviderError("Embedding vector has zero or invalid norm.")

    if normalize:
        return [num / norm for num in floats]
    return floats


def format_document_input(content: str, title: str | None = None) -> str:
    """Format a document chunk using Gemini Embedding 2 inline task framing."""
    clean_content = content.strip() if isinstance(content, str) else ""
    if not clean_content:
        raise ValueError("Document content for embedding must not be empty.")
    clean_title = title.strip() if isinstance(title, str) and title.strip() else "none"
    return f"title: {clean_title} | text: {clean_content}"


def format_query_input(query: str) -> str:
    """Format a user query using Gemini Embedding 2 inline retrieval framing."""
    clean_query = query.strip() if isinstance(query, str) else ""
    if not clean_query:
        raise ValueError("Query text for embedding must not be empty.")
    return f"task: search result | query: {clean_query}"


def _is_transient_error(exc: Exception) -> bool:
    """Return True if an exception appears safe to retry (timeout, 429, 5xx)."""
    if isinstance(exc, (TimeoutError, ConnectionError)):
        return True
    status_code = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    if isinstance(status_code, int) and status_code in _TRANSIENT_STATUS_CODES:
        return True
    msg = str(exc).lower()
    return any(keyword in msg for keyword in _TRANSIENT_KEYWORDS)


def _extract_embedding_values(response: Any) -> list[Any]:
    """Extract the single embedding vector from a ``google-genai`` response."""
    embeddings = getattr(response, "embeddings", None)
    if not embeddings:
        raise RAGProviderError("Embedding provider returned an empty embeddings list.")
    first = embeddings[0]
    values = getattr(first, "values", None)
    if values is None and isinstance(first, dict):
        values = first.get("values")
    if values is None:
        raise RAGProviderError("Embedding response entry is missing 'values'.")
    return list(values)


class GeminiEmbeddingService:
    """Generates validated 768-dimensional document and query embeddings.

    Supports dependency injection via ``client`` (matching ``google.genai.Client``)
    or ``embed_fn(model, contents, output_dimensionality)`` for unit testing.
    """

    def __init__(
        self,
        settings: RAGSettings | None = None,
        *,
        client: Any = None,
        embed_fn: Callable[[str, str, int], Sequence[float]] | None = None,
        max_retries: int = 2,
        retry_delay_seconds: float = 0.5,
        normalize: bool = True,
    ) -> None:
        self.settings = settings if settings is not None else RAGSettings.from_env()
        self._client = client
        self._embed_fn = embed_fn
        self.max_retries = max(0, max_retries)
        self.retry_delay_seconds = max(0.0, retry_delay_seconds)
        self.normalize = normalize

        if not self.settings.gemini_embedding_model:
            raise RAGConfigurationError(
                "Missing required embedding configuration: GEMINI_EMBEDDING_MODEL."
            )
        if self.settings.gemini_embedding_dimensions != DEFAULT_EMBEDDING_DIMENSIONS:
            raise RAGConfigurationError(
                f"GEMINI_EMBEDDING_DIMENSIONS must be {DEFAULT_EMBEDDING_DIMENSIONS}."
            )
        if self._client is None and self._embed_fn is None:
            self.settings.require_embedding_config()

        self.model = self.settings.gemini_embedding_model
        self.dimensions = self.settings.gemini_embedding_dimensions

    def _get_client(self) -> Any:
        if self._client is not None:
            return self._client
        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:
            raise RAGConfigurationError(
                "The 'google-genai' package is required for live Gemini embeddings."
            ) from exc

        timeout_ms = max(1000, int(self.settings.rag_timeout_seconds * 1000))
        self._client = genai.Client(
            api_key=self.settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )
        return self._client

    def _call_provider(self, formatted_text: str) -> list[float]:
        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                if self._embed_fn is not None:
                    raw_values = self._embed_fn(
                        self.model, formatted_text, self.dimensions
                    )
                else:
                    from google.genai import types

                    client = self._get_client()
                    response = client.models.embed_content(
                        model=self.model,
                        contents=formatted_text,
                        config=types.EmbedContentConfig(
                            output_dimensionality=self.dimensions,
                        ),
                    )
                    raw_values = _extract_embedding_values(response)
                return validate_embedding(
                    raw_values,
                    expected_dimensions=self.dimensions,
                    normalize=self.normalize,
                )
            except RAGProviderError:
                raise
            except RAGConfigurationError:
                raise
            except Exception as exc:
                last_exc = exc
                if attempt < self.max_retries and _is_transient_error(exc):
                    if self.retry_delay_seconds > 0:
                        time.sleep(self.retry_delay_seconds * (2**attempt))
                    continue
                break

        known = (self.settings.gemini_api_key, self.settings.database_url)
        safe_msg = redact_secrets(
            f"Embedding request failed ({type(last_exc).__name__}): {last_exc}",
            known_secrets=known,
        )
        raise RAGProviderError(safe_msg) from last_exc

    def embed_document(self, content: str, title: str | None = None) -> list[float]:
        """Generate a validated 768-dimensional embedding for a policy chunk."""
        formatted = format_document_input(content, title=title)
        return self._call_provider(formatted)

    def embed_documents(
        self,
        contents: Sequence[str],
        titles: Sequence[str | None] | None = None,
    ) -> list[list[float]]:
        """Generate one validated 768-dimensional embedding per document chunk."""
        if titles is not None and len(titles) != len(contents):
            raise ValueError("titles length must match contents length.")
        vectors: list[list[float]] = []
        for idx, content in enumerate(contents):
            title = titles[idx] if titles is not None else None
            vectors.append(self.embed_document(content, title=title))
        return vectors

    def embed_query(self, query: str) -> list[float]:
        """Generate a validated 768-dimensional embedding for a user query."""
        formatted = format_query_input(query)
        return self._call_provider(formatted)
