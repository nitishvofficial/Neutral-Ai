"""Configurable sentence-aware Markdown text chunking with deterministic IDs.

Uses the Python standard library only. Preserves section metadata, avoids
mid-sentence splits where possible, prevents empty/duplicate chunks, and emits
stable SHA-256-based chunk identifiers suitable for vector-store upserts.
"""

from __future__ import annotations

import hashlib
import re
from typing import Any

from .document_loader import PolicyDocument

DEFAULT_CHUNK_SIZE = 800
DEFAULT_CHUNK_OVERLAP = 120

_PARAGRAPH_SPLIT_RE = re.compile(r"\n{2,}")
_LIST_OR_QUOTE_LINE_RE = re.compile(r"^[ \t]*(?:[-*+]|\d+[.)]|>)[ \t]+")
_ABBREVIATIONS = (
    "e.g.",
    "i.e.",
    "vs.",
    "etc.",
    "Mr.",
    "Mrs.",
    "Ms.",
    "Dr.",
    "No.",
    "Sec.",
    "Fig.",
)
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])[ \t]+(?=[A-Z0-9\"'(\[])")
_WHITESPACE_RE = re.compile(r"\s+")


def _validate_chunk_params(chunk_size: int, chunk_overlap: int) -> None:
    """Validate chunk sizing parameters strictly (rejecting bool and invalid bounds)."""
    if isinstance(chunk_size, bool) or not isinstance(chunk_size, int) or chunk_size <= 0:
        raise ValueError("chunk_size must be a positive integer.")
    if (
        isinstance(chunk_overlap, bool)
        or not isinstance(chunk_overlap, int)
        or chunk_overlap < 0
    ):
        raise ValueError("chunk_overlap must be a non-negative integer.")
    if chunk_overlap >= chunk_size:
        raise ValueError("chunk_overlap must be strictly smaller than chunk_size.")


def _normalize_for_dedupe(text: str) -> str:
    """Collapse whitespace so formatting-only repeats are detected as duplicates."""
    return _WHITESPACE_RE.sub(" ", text).strip()


def make_chunk_id(
    document_id: str,
    chunk_index: int,
    section: str,
    content: str,
) -> str:
    """Generate a deterministic, process-independent SHA-256 chunk identifier."""
    normalized_content = _normalize_for_dedupe(content)
    payload = f"{document_id}\n{section}\n{chunk_index}\n{normalized_content}"
    digest = hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]
    return f"{document_id}:{chunk_index:04d}:{digest}"


def _split_sentences(block: str) -> list[str]:
    """Split a prose block on sentence boundaries without breaking abbreviations."""
    collapsed = _WHITESPACE_RE.sub(" ", block).strip()
    if not collapsed:
        return []

    raw_parts = _SENTENCE_SPLIT_RE.split(collapsed)
    merged: list[str] = []
    for part in raw_parts:
        candidate = part.strip()
        if not candidate:
            continue
        if merged:
            prev = merged[-1]
            prev_lower = prev.lower()
            ends_with_abbrev = any(
                prev_lower.endswith(abbr.lower()) for abbr in _ABBREVIATIONS
            )
            ends_with_list_num = bool(re.search(r"(?:^|\s)\d+\.$", prev))
            if ends_with_abbrev or ends_with_list_num:
                merged[-1] = f"{prev} {candidate}"
                continue
        merged.append(candidate)
    return merged


def _split_oversized_unit(unit: str, chunk_size: int) -> list[str]:
    """Split a single unit exceeding ``chunk_size`` on word boundaries (then slices)."""
    if len(unit) <= chunk_size:
        return [unit]

    words = unit.split()
    pieces: list[str] = []
    current = ""
    for word in words:
        if len(word) > chunk_size:
            if current:
                pieces.append(current)
                current = ""
            for start in range(0, len(word), chunk_size):
                pieces.append(word[start : start + chunk_size])
            continue
        candidate = word if not current else f"{current} {word}"
        if len(candidate) <= chunk_size:
            current = candidate
        else:
            pieces.append(current)
            current = word
    if current:
        pieces.append(current)
    return pieces


def _split_into_units(text: str, chunk_size: int) -> list[tuple[str, str]]:
    """Break text into ``(separator_before, unit_text)`` atomic units.

    Preserves paragraph breaks (``\\n\\n``), Markdown list/blockquote lines
    (``\\n``), and sentence boundaries (`` ``) wherever possible.
    """
    normalized = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not normalized:
        return []

    paragraphs = [p.strip() for p in _PARAGRAPH_SPLIT_RE.split(normalized) if p.strip()]
    units: list[tuple[str, str]] = []

    for p_idx, paragraph in enumerate(paragraphs):
        p_lines = [line.strip() for line in paragraph.split("\n") if line.strip()]
        is_structured = any(_LIST_OR_QUOTE_LINE_RE.match(line) for line in p_lines)
        first_sep = "\n\n" if p_idx > 0 else ""

        if is_structured:
            for l_idx, line in enumerate(p_lines):
                line_sep = first_sep if l_idx == 0 else "\n"
                if len(line) <= chunk_size:
                    units.append((line_sep, line))
                else:
                    sentences = _split_sentences(line)
                    for s_idx, sentence in enumerate(sentences):
                        s_sep = line_sep if s_idx == 0 else " "
                        for piece_idx, piece in enumerate(
                            _split_oversized_unit(sentence, chunk_size)
                        ):
                            units.append((s_sep if piece_idx == 0 else " ", piece))
        else:
            sentences = _split_sentences(paragraph)
            for s_idx, sentence in enumerate(sentences):
                s_sep = first_sep if s_idx == 0 else " "
                for piece_idx, piece in enumerate(
                    _split_oversized_unit(sentence, chunk_size)
                ):
                    units.append((s_sep if piece_idx == 0 else " ", piece))

    return units


def _trailing_word_suffix(text: str, max_len: int) -> str:
    """Return a word-aligned trailing suffix of at most ``max_len`` characters."""
    if max_len <= 0 or not text:
        return ""
    stripped = text.strip()
    if len(stripped) <= max_len:
        return stripped
    window = stripped[-max_len:]
    first_space = window.find(" ")
    if first_space == -1:
        return ""
    return window[first_space + 1 :].strip()


def _select_overlap(
    current_units: list[tuple[str, str]],
    rendered_chunk: str,
    chunk_overlap: int,
) -> tuple[list[tuple[str, str]], str]:
    """Select sentence/unit overlap (or word-aligned fallback) for the next chunk."""
    if chunk_overlap <= 0 or not current_units:
        return [], ""

    selected: list[tuple[str, str]] = []
    # Never carry over every unit from current_units so the window always advances.
    for sep, text in reversed(current_units[1:]):
        trial = [(sep, text), *selected]
        rendered = _render_units(trial)
        if len(rendered) <= chunk_overlap:
            selected = trial
        else:
            break

    if selected:
        return selected, _render_units(selected)

    suffix = _trailing_word_suffix(rendered_chunk, chunk_overlap)
    if suffix:
        return [("", suffix)], suffix
    return [], ""


def _render_units(units: list[tuple[str, str]]) -> str:
    """Join ``(separator, text)`` units, omitting the separator on the first unit."""
    if not units:
        return ""
    parts = [units[0][1]]
    for sep, text in units[1:]:
        parts.append(sep if sep else " ")
        parts.append(text)
    return "".join(parts)


def chunk_text(
    text: str,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[str]:
    """Split text into bounded, sentence-aware, deduplicated chunks with overlap.

    Args:
        text: Input text to split.
        chunk_size: Maximum character length per emitted chunk (must be > 0).
        chunk_overlap: Target overlap characters carried between consecutive
            chunks (must satisfy ``0 <= chunk_overlap < chunk_size``).

    Returns:
        Ordered list of non-empty, deduplicated chunk strings.

    Raises:
        ValueError: If ``chunk_size`` or ``chunk_overlap`` is invalid.
    """
    _validate_chunk_params(chunk_size, chunk_overlap)
    units = _split_into_units(text, chunk_size)
    if not units:
        return []

    chunks: list[str] = []
    seen: set[str] = set()
    current_units: list[tuple[str, str]] = []
    has_new_content = False

    def _emit() -> str:
        nonlocal has_new_content
        rendered = _render_units(current_units).strip()
        if rendered and has_new_content:
            key = _normalize_for_dedupe(rendered)
            if key and key not in seen:
                seen.add(key)
                chunks.append(rendered)
        has_new_content = False
        return rendered

    for sep, unit_text in units:
        if not current_units:
            current_units = [("", unit_text)]
            has_new_content = True
            continue

        join_sep = sep if sep else " "
        candidate_len = len(_render_units(current_units)) + len(join_sep) + len(unit_text)
        if candidate_len <= chunk_size:
            current_units.append((join_sep, unit_text))
            has_new_content = True
            continue

        emitted_text = _emit()
        overlap_units, overlap_rendered = _select_overlap(
            current_units=current_units,
            rendered_chunk=emitted_text,
            chunk_overlap=chunk_overlap,
        )
        # Ensure overlap + new unit still fits inside chunk_size.
        if (
            overlap_units
            and len(overlap_rendered) + len(join_sep) + len(unit_text) <= chunk_size
        ):
            current_units = [("", overlap_units[0][1]), *overlap_units[1:], (join_sep, unit_text)]
        else:
            current_units = [("", unit_text)]
        has_new_content = True

    _emit()
    return chunks


def chunk_document(
    document: PolicyDocument,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    chunk_overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> list[dict[str, Any]]:
    """Chunk every section of a ``PolicyDocument`` while preserving metadata.

    Each returned dictionary contains the required ingestion fields
    (``document_id``, ``document_name``, ``chunk_id``, ``chunk_index``,
    ``section``, ``content``, ``source_path``) plus structured ``metadata``
    ready for future embedding and Supabase ``pgvector`` storage.
    """
    _validate_chunk_params(chunk_size, chunk_overlap)
    emitted: list[dict[str, Any]] = []
    seen_section_content: set[tuple[str, str]] = set()
    chunk_index = 0

    for section in document.sections:
        raw_chunks = chunk_text(
            section.content,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )
        for content in raw_chunks:
            cleaned = content.strip()
            if not cleaned:
                continue
            dedupe_key = (section.section, _normalize_for_dedupe(cleaned))
            if dedupe_key in seen_section_content:
                continue
            seen_section_content.add(dedupe_key)

            chunk_id = make_chunk_id(
                document_id=document.document_id,
                chunk_index=chunk_index,
                section=section.section,
                content=cleaned,
            )
            emitted.append(
                {
                    "document_id": document.document_id,
                    "document_name": document.document_name,
                    "chunk_id": chunk_id,
                    "chunk_index": chunk_index,
                    "section": section.section,
                    "content": cleaned,
                    "source_path": document.source_path,
                    "metadata": {
                        "document_title": document.title,
                        "heading": section.heading,
                        "heading_level": section.level,
                        "heading_path": list(section.heading_path),
                        "char_count": len(cleaned),
                    },
                }
            )
            chunk_index += 1

    return emitted
