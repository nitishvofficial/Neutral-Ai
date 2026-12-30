"""Unit tests for deterministic supplier quotation analysis."""

from __future__ import annotations

import copy
from decimal import Decimal
import json
from pathlib import Path
import tempfile
import unittest

from app.ai.supplier_analysis import compare_supplier_quotes, load_supplier_quotes

DEMO_QUOTES_PATH = (
    Path(__file__).resolve().parents[5] / "data" / "quotations" / "supplier_quotes.json"
)


class SupplierAnalysisTests(unittest.TestCase):
    """Verify deterministic totals, rankings, validation, and edge cases."""

    def setUp(self) -> None:
        self.quantity, self.quotations = load_supplier_quotes(DEMO_QUOTES_PATH)

    def test_demo_dataset_totals_and_highlights(self) -> None:
        result = compare_supplier_quotes(self.quantity, self.quotations)

        self.assertEqual(result["quantity"], 80)
        self.assertEqual(result["currency"], "INR")
        self.assertEqual(result["quotation_count"], 3)

        by_supplier = {row["supplier"]: row for row in result["comparisons"]}
        self.assertEqual(by_supplier["Supplier A"]["total_price"], 4_400_000)
        self.assertEqual(by_supplier["Supplier B"]["total_price"], 4_160_000)
        self.assertEqual(by_supplier["Supplier C"]["total_price"], 4_640_000)

        self.assertEqual(by_supplier["Supplier A"]["formatted_total"], "4,400,000 INR")
        self.assertEqual(by_supplier["Supplier B"]["formatted_total"], "4,160,000 INR")
        self.assertEqual(by_supplier["Supplier C"]["formatted_total"], "4,640,000 INR")

        self.assertEqual(by_supplier["Supplier A"]["price_diff_from_cheapest"], 240_000)
        self.assertEqual(by_supplier["Supplier A"]["price_diff_pct_from_cheapest"], 5.77)
        self.assertEqual(by_supplier["Supplier B"]["price_diff_from_cheapest"], 0)
        self.assertEqual(by_supplier["Supplier C"]["price_diff_from_cheapest"], 480_000)
        self.assertEqual(by_supplier["Supplier C"]["price_diff_pct_from_cheapest"], 11.54)

        self.assertEqual(
            by_supplier["Supplier A"]["delivery_diff_days_from_fastest"], 5
        )
        self.assertEqual(
            by_supplier["Supplier B"]["delivery_diff_days_from_fastest"], 15
        )
        self.assertEqual(
            by_supplier["Supplier C"]["delivery_diff_days_from_fastest"], 0
        )

        self.assertEqual(
            by_supplier["Supplier A"]["warranty_diff_years_from_longest"], -1
        )
        self.assertEqual(
            by_supplier["Supplier B"]["warranty_diff_years_from_longest"], 0
        )
        self.assertEqual(
            by_supplier["Supplier C"]["warranty_diff_years_from_longest"], 0
        )

        highlights = result["highlights"]
        self.assertEqual(highlights["cheapest"]["suppliers"], ["Supplier B"])
        self.assertEqual(highlights["cheapest"]["total_price"], 4_160_000)
        self.assertEqual(highlights["fastest_delivery"]["suppliers"], ["Supplier C"])
        self.assertEqual(highlights["fastest_delivery"]["delivery_days"], 10)
        self.assertEqual(
            highlights["longest_warranty"]["suppliers"], ["Supplier B", "Supplier C"]
        )
        self.assertEqual(highlights["longest_warranty"]["warranty_years"], 3)

        rec = result["recommendation"]
        self.assertEqual(rec["status"], "requires_human_review")
        self.assertIs(rec["auto_approved"], False)
        self.assertIsNone(rec["selected_supplier"])
        self.assertEqual(rec["calculation_method"], "deterministic_python_decimal")

        trade_off_suppliers = [entry["supplier"] for entry in rec["trade_offs"]]
        self.assertEqual(
            trade_off_suppliers, ["Supplier A", "Supplier B", "Supplier C"]
        )

        priorities = [opt["priority"] for opt in rec["options"]]
        self.assertIn("lowest_total_cost", priorities)
        self.assertIn("fastest_delivery", priorities)
        self.assertIn("longest_warranty", priorities)
        self.assertIn("middle_ground_review", priorities)

        # Ensure output is strictly JSON-serializable for API integration.
        serialized = json.dumps(result)
        self.assertIsInstance(serialized, str)

    def test_input_is_not_mutated(self) -> None:
        snapshot = copy.deepcopy(self.quotations)
        compare_supplier_quotes(self.quantity, self.quotations)
        self.assertEqual(self.quotations, snapshot)

    def test_invalid_quantity(self) -> None:
        invalid_values = [0, -1, -80, 1.5, "80", None, True, False]
        for bad_qty in invalid_values:
            with self.subTest(quantity=bad_qty):
                with self.assertRaises(ValueError):
                    compare_supplier_quotes(bad_qty, self.quotations)  # type: ignore[arg-type]

    def test_empty_or_invalid_quotation_list(self) -> None:
        for bad_list in ([], None, "not-a-list", b"bytes", {"supplier": "A"}):
            with self.subTest(quotations=bad_list):
                with self.assertRaises(ValueError):
                    compare_supplier_quotes(10, bad_list)  # type: ignore[arg-type]

    def test_missing_supplier_fields(self) -> None:
        required_fields = ("supplier", "unit_price", "delivery_days", "warranty_years")
        for field in required_fields:
            quote = dict(self.quotations[0])
            del quote[field]
            with self.subTest(missing=field):
                with self.assertRaisesRegex(ValueError, field):
                    compare_supplier_quotes(10, [quote])

        for field in required_fields:
            quote = dict(self.quotations[0])
            quote[field] = None
            with self.subTest(null_field=field):
                with self.assertRaisesRegex(ValueError, field):
                    compare_supplier_quotes(10, [quote])

        with self.subTest(blank_supplier=True):
            quote = dict(self.quotations[0], supplier="   ")
            with self.assertRaises(ValueError):
                compare_supplier_quotes(10, [quote])

        with self.subTest(non_mapping_item=True):
            with self.assertRaises(ValueError):
                compare_supplier_quotes(10, ["Supplier A"])  # type: ignore[list-item]

    def test_negative_and_invalid_unit_price(self) -> None:
        for bad_price in (-1, -0.01, float("nan"), float("inf"), float("-inf"), True, "55000"):
            quote = dict(self.quotations[0], unit_price=bad_price)
            with self.subTest(unit_price=bad_price):
                with self.assertRaises(ValueError):
                    compare_supplier_quotes(10, [quote])

    def test_invalid_delivery_and_warranty_values(self) -> None:
        for bad_days in (-1, 10.5, True, "10"):
            quote = dict(self.quotations[0], delivery_days=bad_days)
            with self.subTest(delivery_days=bad_days):
                with self.assertRaises(ValueError):
                    compare_supplier_quotes(10, [quote])

        for bad_warranty in (-1, float("nan"), float("inf"), False, "2"):
            quote = dict(self.quotations[0], warranty_years=bad_warranty)
            with self.subTest(warranty_years=bad_warranty):
                with self.assertRaises(ValueError):
                    compare_supplier_quotes(10, [quote])

    def test_duplicate_supplier_and_mixed_currency_rejected(self) -> None:
        dup_quotes = [
            {"supplier": "Supplier A", "unit_price": 50000, "delivery_days": 10, "warranty_years": 2},
            {"supplier": " supplier a ", "unit_price": 49000, "delivery_days": 12, "warranty_years": 3},
        ]
        with self.assertRaisesRegex(ValueError, "Duplicate supplier"):
            compare_supplier_quotes(5, dup_quotes)

        mixed_currency = [
            {"supplier": "Supplier A", "unit_price": 50000, "currency": "INR", "delivery_days": 10, "warranty_years": 2},
            {"supplier": "Supplier B", "unit_price": 600, "currency": "USD", "delivery_days": 10, "warranty_years": 2},
        ]
        with self.assertRaisesRegex(ValueError, "same currency"):
            compare_supplier_quotes(5, mixed_currency)

        blank_currency = [
            {"supplier": "Supplier A", "unit_price": 50000, "currency": "  ", "delivery_days": 10, "warranty_years": 2},
        ]
        with self.assertRaisesRegex(ValueError, "currency"):
            compare_supplier_quotes(5, blank_currency)

    def test_single_supplier_and_all_way_tie(self) -> None:
        single = compare_supplier_quotes(5, [self.quotations[0]])
        self.assertEqual(single["highlights"]["cheapest"]["suppliers"], ["Supplier A"])
        self.assertEqual(single["highlights"]["fastest_delivery"]["suppliers"], ["Supplier A"])
        self.assertEqual(single["highlights"]["longest_warranty"]["suppliers"], ["Supplier A"])
        self.assertIs(single["recommendation"]["auto_approved"], False)
        self.assertIsNone(single["recommendation"]["selected_supplier"])
        self.assertEqual(
            single["recommendation"]["options"][0]["priority"],
            "single_quotation_review",
        )

        tied_quotes = [
            {"supplier": "Alpha", "unit_price": 1000, "delivery_days": 7, "warranty_years": 2},
            {"supplier": "Beta", "unit_price": 1000, "delivery_days": 7, "warranty_years": 2},
        ]
        tied = compare_supplier_quotes(4, tied_quotes)
        self.assertEqual(tied["highlights"]["cheapest"]["suppliers"], ["Alpha", "Beta"])
        self.assertEqual(tied["highlights"]["fastest_delivery"]["suppliers"], ["Alpha", "Beta"])
        self.assertEqual(tied["highlights"]["longest_warranty"]["suppliers"], ["Alpha", "Beta"])

    def test_decimal_precision_and_zero_unit_price(self) -> None:
        decimal_quotes = [
            {"supplier": "Precision A", "unit_price": 0.1, "delivery_days": 1, "warranty_years": 1},
            {"supplier": "Precision B", "unit_price": Decimal("55000.25"), "delivery_days": 2, "warranty_years": 1.5},
        ]
        result = compare_supplier_quotes(3, decimal_quotes)
        by_supplier = {row["supplier"]: row for row in result["comparisons"]}
        self.assertEqual(by_supplier["Precision A"]["total_price"], 0.3)
        self.assertEqual(by_supplier["Precision B"]["total_price"], 165000.75)

        zero_quotes = [
            {"supplier": "Zero A", "unit_price": 0, "delivery_days": 0, "warranty_years": 0},
            {"supplier": "Paid B", "unit_price": 100, "delivery_days": 5, "warranty_years": 1},
        ]
        zero_res = compare_supplier_quotes(10, zero_quotes)
        zero_by_supplier = {row["supplier"]: row for row in zero_res["comparisons"]}
        self.assertEqual(zero_by_supplier["Zero A"]["total_price"], 0)
        self.assertIsNone(zero_by_supplier["Zero A"]["price_diff_pct_from_cheapest"])
        self.assertIsNone(zero_by_supplier["Paid B"]["price_diff_pct_from_cheapest"])

    def test_default_and_normalized_currency(self) -> None:
        result = compare_supplier_quotes(
            2,
            [
                {"supplier": "Norm A", "unit_price": 100, "currency": " inr ", "delivery_days": 3, "warranty_years": 1},
                {"supplier": "Norm B", "unit_price": 120, "delivery_days": 2, "warranty_years": 1},
            ],
        )
        self.assertEqual(result["currency"], "INR")

    def test_load_supplier_quotes_validation(self) -> None:
        with tempfile.TemporaryDirectory() as tmp_dir:
            tmp_path = Path(tmp_dir)
            cases = {
                "list_root.json": "[]",
                "missing_keys.json": '{"quantity": 10}',
                "bad_quotations.json": '{"quantity": 10, "quotations": {}}',
            }
            for filename, payload in cases.items():
                target = tmp_path / filename
                target.write_text(payload, encoding="utf-8")
                with self.subTest(file=filename):
                    with self.assertRaises(ValueError):
                        load_supplier_quotes(target)


if __name__ == "__main__":
    unittest.main()
