"""Markdown policy document discovery, UTF-8 loading, and section parsing.

Uses the Python standard library only. Designed for deterministic procurement
policy ingestion ahead of embedding and vector-store indexing.
"""

from __future__ import annotations

from dataclasses import dataclass
import hashlib
from pathlib import Path
import re
from typing import Any

_ATX_HEADING_RE = re.compile(r"^(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$")
_FENCE_RE = re.compile(r"^[ \t]*(`{3,}|~{3,})")


@dataclass(frozen=True)
class DocumentSection:
    """Single Markdown section with its full heading hierarchy."""

    heading: str
    level: int
    heading_path: tuple[str, ...]
    section: str
    content: str

    def to_dict(self) -> dict[str, Any]:
        """Serialize section metadata and content to a plain dictionary."""
        return {
            "heading": self.heading,
            "level": self.level,
            "heading_path": list(self.heading_path),
            "section": self.section,
            "content": self.content,
        }


@dataclass(frozen=True)
class PolicyDocument:
    """Loaded Markdown policy document with parsed sections and identifiers."""

    document_id: str
    document_name: str
    title: str
    source_path: str
    raw_content: str
    sections: tuple[DocumentSection, ...]

    def to_dict(self) -> dict[str, Any]:
        """Serialize the document and its sections to a plain dictionary."""
        return {
            "document_id": self.document_id,
            "document_name": self.document_name,
            "title": self.title,
            "source_path": self.source_path,
            "raw_content": self.raw_content,
            "sections": [sec.to_dict() for sec in self.sections],
        }


def _make_document_id(relative_posix_path: str) -> str:
    """Generate a deterministic, OS-independent document identifier."""
    digest = hashlib.sha256(relative_posix_path.encode("utf-8")).hexdigest()[:16]
    return f"doc_{digest}"


def _format_source_path(
    file_path: Path,
    base_dir: Path | None,
    display_root: str | Path | None,
) -> str:
    """Build a deterministic POSIX source path without leaking unnecessary variance."""
    if base_dir is not None:
        rel = file_path.resolve().relative_to(base_dir.resolve())
        if display_root is not None:
            root_path = Path(display_root)
            if not root_path.is_absolute():
                return (root_path / rel).as_posix()
        return (base_dir.resolve() / rel).as_posix()
    if display_root is not None and not Path(display_root).is_absolute():
        return Path(display_root).as_posix()
    return file_path.as_posix()


def extract_sections(
    markdown_text: str,
    default_heading: str = "Document",
) -> list[DocumentSection]:
    """Parse Markdown text into ordered sections preserving heading hierarchy.

    Fenced code blocks (``` or ~~~) are ignored when detecting headings so lines
    starting with ``#`` inside code examples are kept as body content. Sections
    with empty or whitespace-only bodies are omitted.
    """
    normalized = markdown_text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = normalized.removeprefix("\ufeff")

    lines = normalized.split("\n")
    sections: list[DocumentSection] = []
    heading_stack: list[tuple[int, str]] = []
    current_lines: list[str] = []
    in_fence = False
    fence_char = ""
    fence_len = 0

    def _flush() -> None:
        body = "\n".join(current_lines).strip()
        current_lines.clear()
        if not body:
            return
        if heading_stack:
            level, heading = heading_stack[-1]
            heading_path = tuple(item[1] for item in heading_stack)
        else:
            level = 0
            heading = default_heading
            heading_path = (default_heading,)
        sections.append(
            DocumentSection(
                heading=heading,
                level=level,
                heading_path=heading_path,
                section=" > ".join(heading_path),
                content=body,
            )
        )

    for line in lines:
        fence_match = _FENCE_RE.match(line)
        if fence_match:
            marker = fence_match.group(1)
            if not in_fence:
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
            elif marker[0] == fence_char and len(marker) >= fence_len:
                in_fence = False
                fence_char = ""
                fence_len = 0
            current_lines.append(line)
            continue

        if not in_fence:
            heading_match = _ATX_HEADING_RE.match(line)
            if heading_match:
                _flush()
                level = len(heading_match.group(1))
                heading_text = heading_match.group(2).strip()
                while heading_stack and heading_stack[-1][0] >= level:
                    heading_stack.pop()
                heading_stack.append((level, heading_text))
                continue

        current_lines.append(line)

    _flush()
    return sections


def discover_policy_files(directory_path: str | Path) -> list[Path]:
    """Discover Markdown (``.md``) policy files sorted deterministically.

    Args:
        directory_path: Directory containing Markdown policy documents.

    Returns:
        Sorted list of Markdown file paths relative ordering by POSIX path.

    Raises:
        FileNotFoundError: If ``directory_path`` does not exist.
        NotADirectoryError: If ``directory_path`` is not a directory.
    """
    directory = Path(directory_path)
    if not directory.exists():
        raise FileNotFoundError(f"Policy directory not found: '{directory}'.")
    if not directory.is_dir():
        raise NotADirectoryError(f"Policy path is not a directory: '{directory}'.")

    files = [
        path
        for path in directory.rglob("*")
        if path.is_file() and path.suffix.lower() == ".md"
    ]
    files.sort(key=lambda p: p.relative_to(directory).as_posix().casefold())
    return files


def load_markdown_document(
    file_path: str | Path,
    *,
    base_dir: str | Path | None = None,
    display_root: str | Path | None = None,
) -> PolicyDocument:
    """Load and parse a single UTF-8 Markdown policy document.

    Args:
        file_path: Path to a Markdown file.
        base_dir: Optional root directory used to compute a stable relative
            ``document_id``. Defaults to the file's own name when omitted.
        display_root: Optional directory string used to format ``source_path``
            cleanly when ``base_dir`` is relative (e.g., ``"data/policies"``).

    Returns:
        Parsed ``PolicyDocument`` instance.

    Raises:
        FileNotFoundError: If the file does not exist.
        ValueError: If the path is not a regular file, encoding is invalid
            UTF-8, or the document contains no readable body content.
        OSError: If the file cannot be read due to OS/permission errors.
    """
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"Policy document not found: '{path}'.")
    if not path.is_file():
        raise ValueError(f"Policy path is not a file: '{path}'.")

    try:
        raw_text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError as exc:
        raise ValueError(
            f"Invalid UTF-8 encoding in policy document '{path}': {exc}"
        ) from exc

    normalized = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    normalized = normalized.removeprefix("\ufeff")
    if not normalized.strip():
        raise ValueError(f"Policy document is empty: '{path}'.")

    base_path = Path(base_dir) if base_dir is not None else None
    if base_path is not None:
        relative_posix = path.resolve().relative_to(base_path.resolve()).as_posix()
    else:
        relative_posix = path.name

    fallback_title = path.stem.replace("_", " ").replace("-", " ").strip().title()
    sections = extract_sections(normalized, default_heading=fallback_title or path.name)
    if not sections:
        raise ValueError(
            f"Policy document contains no readable section content: '{path}'."
        )

    title = next(
        (sec.heading_path[0] for sec in sections if sec.level >= 1 and sec.heading_path),
        fallback_title or path.name,
    )
    document_id = _make_document_id(relative_posix)
    source_path = _format_source_path(
        file_path=path,
        base_dir=base_path,
        display_root=display_root if display_root is not None else base_dir,
    )

    return PolicyDocument(
        document_id=document_id,
        document_name=path.name,
        title=title,
        source_path=source_path,
        raw_content=normalized,
        sections=tuple(sections),
    )


def load_policy_documents(directory_path: str | Path) -> list[PolicyDocument]:
    """Discover and load all Markdown policy documents in ``directory_path``.

    Raises immediately on missing directory, empty documents, invalid UTF-8, or
    unreadable files so compliance documents are never silently dropped.
    """
    files = discover_policy_files(directory_path)
    return [
        load_markdown_document(
            file_path,
            base_dir=directory_path,
            display_root=directory_path,
        )
        for file_path in files
    ]
