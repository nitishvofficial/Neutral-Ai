"""Unit tests for the Phase 2 RAG document ingestion pipeline."""

from __future__ import annotations

import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from app.rag import (
    chunk_document,
    chunk_text,
    discover_policy_files,
    extract_sections,
    ingest_policy_documents,
    load_markdown_document,
    load_policy_documents,
    make_chunk_id,
)

REPO_ROOT = Path(__file__).resolve().parents[5]
POLICIES_DIR = REPO_ROOT / "data" / "policies"

EXPECTED_POLICY_FILES = [
    "delivery_and_warranty_policy.md",
    "procurement_approval_policy.md",
    "supplier_selection_policy.md",
]
REQUIRED_CHUNK_KEYS = {
    "document_id",
    "document_name",
    "chunk_id",
    "chunk_index",
    "section",
    "content",
    "source_path",
}


class RagIngestionTests(unittest.TestCase):
    """Verify policy loading, section parsing, chunking, IDs, and metadata."""

    def test_load_all_three_existing_policies(self) -> None:
        docs = load_policy_documents(POLICIES_DIR)
        self.assertEqual([d.document_name for d in docs], EXPECTED_POLICY_FILES)
        for doc in docs:
            self.assertTrue(doc.document_id.startswith("doc_"))
            self.assertTrue(doc.title)
            self.assertGreaterEqual(len(doc.sections), 7)

        chunks = ingest_policy_documents(POLICIES_DIR)
        self.assertGreater(len(chunks), 0)

        doc_names = sorted({chunk["document_name"] for chunk in chunks})
        self.assertEqual(doc_names, EXPECTED_POLICY_FILES)

        chunk_ids = [chunk["chunk_id"] for chunk in chunks]
        self.assertEqual(len(chunk_ids), len(set(chunk_ids)))

        by_doc: dict[str, list[int]] = {}
        for chunk in chunks:
            self.assertTrue(REQUIRED_CHUNK_KEYS.issubset(chunk.keys()))
            self.assertTrue(chunk["content"].strip())
            self.assertGreaterEqual(chunk["metadata"]["heading_level"], 1)
            if chunk["metadata"]["heading_level"] >= 2:
                self.assertIn(" > ", chunk["section"])
            self.assertEqual(chunk["metadata"]["char_count"], len(chunk["content"]))
            self.assertEqual(
                chunk["section"], " > ".join(chunk["metadata"]["heading_path"])
            )
            by_doc.setdefault(chunk["document_name"], []).append(chunk["chunk_index"])

        for name, indices in by_doc.items():
            with self.subTest(document=name):
                self.assertEqual(indices, list(range(len(indices))))

        # Output must serialize cleanly to JSON for downstream embedding/DB pipelines.
        self.assertIsInstance(json.dumps(chunks), str)

    def test_missing_files_and_invalid_paths(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            missing_file = tmp_path / "does_not_exist.md"
            missing_dir = tmp_path / "missing_dir"
            regular_file = tmp_path / "policy.md"
            regular_file.write_text("# Title\n\nBody.", encoding="utf-8")

            with self.assertRaises(FileNotFoundError):
                load_markdown_document(missing_file)
            with self.assertRaises(FileNotFoundError):
                discover_policy_files(missing_dir)
            with self.assertRaises(FileNotFoundError):
                ingest_policy_documents(missing_dir)
            with self.assertRaises(NotADirectoryError):
                discover_policy_files(regular_file)
            with self.assertRaises(ValueError):
                load_markdown_document(tmp_path)

    def test_empty_and_heading_only_files_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            for name, content in (
                ("empty.md", ""),
                ("whitespace.md", "   \n\t\r\n  "),
                ("headings_only.md", "# Title\n\n## Section 1\n\n### Sub\n"),
            ):
                target = tmp_path / name
                target.write_text(content, encoding="utf-8")
                with self.subTest(file=name):
                    with self.assertRaises(ValueError):
                        load_markdown_document(target)
                    with self.assertRaises(ValueError):
                        ingest_policy_documents(tmp_path)
                target.unlink()

    def test_invalid_utf8_encoding_and_unreadable_file(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            bad_file = tmp_path / "bad_encoding.md"
            bad_file.write_bytes(b"\xff\xfe\x80invalid-utf8")

            with self.assertRaises(ValueError) as ctx:
                load_markdown_document(bad_file)
            self.assertIsInstance(ctx.exception.__cause__, UnicodeDecodeError)

            with self.assertRaises(ValueError):
                ingest_policy_documents(tmp_path)

            good_file = tmp_path / "unreadable.md"
            good_file.write_text("# Policy\n\nReadable text.", encoding="utf-8")
            with patch.object(Path, "read_text", side_effect=PermissionError("denied")):
                with self.assertRaises(PermissionError):
                    load_markdown_document(good_file)

    def test_empty_directory_and_nested_discovery(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            self.assertEqual(ingest_policy_documents(tmp_path), [])

            (tmp_path / ".gitkeep").write_text("", encoding="utf-8")
            (tmp_path / "notes.txt").write_text("ignore me", encoding="utf-8")
            nested = tmp_path / "sub"
            nested.mkdir()
            (tmp_path / "b.md").write_text("# B\n\nBody B.", encoding="utf-8")
            (nested / "a.MD").write_text("# A\n\nBody A.", encoding="utf-8")

            discovered = discover_policy_files(tmp_path)
            self.assertEqual(
                [p.relative_to(tmp_path).as_posix() for p in discovered],
                ["b.md", "sub/a.MD"],
            )

    def test_chunk_size_and_invalid_parameters(self) -> None:
        text = (
            "Procurement requests must include a clear business justification. "
            "Multiple supplier quotations should be compared on the same basis. "
            "Deterministic Python code calculates every quotation total. "
            "Final supplier selection requires explicit human approval."
        )
        chunks = chunk_text(text, chunk_size=100, chunk_overlap=20)
        self.assertGreater(len(chunks), 2)
        for chunk in chunks:
            self.assertTrue(chunk.strip())
            self.assertLessEqual(len(chunk), 100)

        long_token = "https://example.com/" + ("a" * 200)
        sliced = chunk_text(long_token, chunk_size=50, chunk_overlap=10)
        self.assertGreater(len(sliced), 1)
        for piece in sliced:
            self.assertLessEqual(len(piece), 50)

        for bad_size, bad_overlap in (
            (0, 0),
            (-10, 0),
            (True, 0),
            ("100", 0),
            (50, -1),
            (50, 50),
            (50, 60),
            (50, False),
        ):
            with self.subTest(chunk_size=bad_size, chunk_overlap=bad_overlap):
                with self.assertRaises(ValueError):
                    chunk_text(text, chunk_size=bad_size, chunk_overlap=bad_overlap)  # type: ignore[arg-type]

    def test_chunk_overlap_and_sentence_preservation(self) -> None:
        # Whole-sentence overlap when trailing sentence fits inside chunk_overlap.
        sentences = [
            "Alpha policy rule one.",
            "Beta policy rule two.",
            "Gamma policy rule three.",
            "Delta policy rule four.",
        ]
        prose = " ".join(sentences)
        chunks = chunk_text(prose, chunk_size=55, chunk_overlap=26)
        self.assertGreaterEqual(len(chunks), 3)
        self.assertIn("Beta policy rule two.", chunks[0])
        self.assertIn("Beta policy rule two.", chunks[1])
        self.assertIn("Gamma policy rule three.", chunks[1])
        self.assertIn("Gamma policy rule three.", chunks[2])

        # Word-aligned overlap fallback when overlap < sentence length.
        tight_chunks = chunk_text(prose, chunk_size=55, chunk_overlap=12)
        self.assertGreaterEqual(len(tight_chunks), 2)
        first_tail = tight_chunks[0].split()[-1]
        self.assertTrue(
            tight_chunks[1].startswith(first_tail) or first_tail in tight_chunks[1]
        )

        # Abbreviations and numbered prefixes should not trigger spurious splits.
        abbrev_text = (
            "1. Purpose requires standard docs e.g. quotes v1.2 for review. "
            "Second sentence confirms approval."
        )
        abbrev_chunks = chunk_text(abbrev_text, chunk_size=70, chunk_overlap=0)
        self.assertEqual(len(abbrev_chunks), 2)
        self.assertEqual(
            abbrev_chunks[0],
            "1. Purpose requires standard docs e.g. quotes v1.2 for review.",
        )
        self.assertEqual(abbrev_chunks[1], "Second sentence confirms approval.")

    def test_heading_hierarchy_and_code_fences_preserved(self) -> None:
        markdown = (
            "Preamble note before headings.\n\n"
            "# Main Policy\n\n"
            "Intro notice.\n\n"
            "## 1. Overview\n\n"
            "Overview body.\n\n"
            "### 1.1 Details\n\n"
            "```bash\n"
            "# This shell comment is not a heading\n"
            "echo ok\n"
            "```\n\n"
            "## Empty Section\n\n"
            "## 2. Rules\n\n"
            "Rules body.\n"
        )
        sections = extract_sections(markdown, default_heading="Policy Preamble")
        paths = [s.heading_path for s in sections]
        self.assertEqual(
            paths,
            [
                ("Policy Preamble",),
                ("Main Policy",),
                ("Main Policy", "1. Overview"),
                ("Main Policy", "1. Overview", "1.1 Details"),
                ("Main Policy", "2. Rules"),
            ],
        )
        self.assertIn("# This shell comment is not a heading", sections[3].content)
        self.assertEqual(sections[3].level, 3)

    def test_deterministic_ids_across_runs_and_invocation_paths(self) -> None:
        first = ingest_policy_documents(POLICIES_DIR)
        second = ingest_policy_documents(POLICIES_DIR)
        self.assertEqual(first, second)

        rel_dir = os.path.relpath(POLICIES_DIR, Path.cwd())
        rel_prefix = Path(rel_dir).as_posix().rstrip("/") + "/"
        rel_chunks = ingest_policy_documents(rel_dir)
        self.assertEqual(
            [(c["document_id"], c["chunk_id"], c["content"]) for c in first],
            [(c["document_id"], c["chunk_id"], c["content"]) for c in rel_chunks],
        )
        self.assertTrue(
            all(c["source_path"].startswith(rel_prefix) for c in rel_chunks)
        )

        direct_id_a = make_chunk_id("doc_1234", 0, "Title > Sec", "Hello   world.")
        direct_id_b = make_chunk_id("doc_1234", 0, "Title > Sec", "Hello world.")
        self.assertEqual(direct_id_a, direct_id_b)

    def test_duplicate_prevention_and_metadata_correctness(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            doc_path = tmp_path / "dup_policy.md"
            doc_path.write_text(
                "# Dup Policy\n\n"
                "## Section One\n\n"
                "Repeated clause text for testing.\n\n"
                "## Section One\n\n"
                "Repeated clause text for testing.\n",
                encoding="utf-8",
            )
            doc = load_markdown_document(doc_path, base_dir=tmp_path)
            chunks = chunk_document(doc, chunk_size=200, chunk_overlap=40)
            self.assertEqual(len(chunks), 1)

            chunk = chunks[0]
            self.assertEqual(chunk["document_name"], "dup_policy.md")
            self.assertEqual(chunk["chunk_index"], 0)
            self.assertEqual(chunk["section"], "Dup Policy > Section One")
            self.assertEqual(chunk["content"], "Repeated clause text for testing.")
            self.assertEqual(chunk["metadata"]["document_title"], "Dup Policy")
            self.assertEqual(chunk["metadata"]["heading"], "Section One")
            self.assertEqual(chunk["metadata"]["heading_level"], 2)
            self.assertEqual(
                chunk["metadata"]["heading_path"], ["Dup Policy", "Section One"]
            )
            self.assertEqual(chunk["metadata"]["char_count"], len(chunk["content"]))

        repeated_chunks = chunk_text(
            "Same sentence here. Same sentence here. Same sentence here.",
            chunk_size=25,
            chunk_overlap=0,
        )
        self.assertEqual(repeated_chunks, ["Same sentence here."])

    def test_utf8_bom_handled_cleanly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            bom_file = tmp_path / "bom_policy.md"
            bom_file.write_bytes("\ufeff# BOM Policy\n\nValid body.".encode("utf-8"))
            doc = load_markdown_document(bom_file, base_dir=tmp_path)
            self.assertEqual(doc.title, "BOM Policy")
            self.assertEqual(doc.sections[0].content, "Valid body.")


if __name__ == "__main__":
    unittest.main()
