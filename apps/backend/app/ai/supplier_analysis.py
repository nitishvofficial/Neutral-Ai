"""Deterministic supplier quotation comparison for procurement demos.

All financial totals and deltas are computed strictly with Python ``Decimal``
arithmetic. No LLM is used for calculations, and this module never approves
or selects a supplier automatically.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import json
from pathlib import Path
from typing import Any

REQUIRED_QUOTE_FIELDS: tuple[str, ...] = (
    "supplier",
    "unit_price",
    "delivery_days",
    "warranty_years",
)
DEFAULT_CURRENCY = "INR"
_TWO_PLACES = Decimal("0.01")


@dataclass(frozen=True)
class _ValidatedQuote:
    supplier: str
    unit_price: Decimal
    total_price: Decimal
    currency: str
    delivery_days: int
    warranty_years: Decimal


def _to_decimal(value: Any, field_name: str, index: int) -> Decimal:
    """Validate and convert a numeric input to a finite Decimal."""
    if isinstance(value, bool) or not isinstance(value, (int, float, Decimal)):
        raise ValueError(
            f"Quotation at index {index}: '{field_name}' must be a finite number."
        )
    try:
        dec = value if isinstance(value, Decimal) else Decimal(str(value))
    except InvalidOperation as exc:
        raise ValueError(
            f"Quotation at index {index}: '{field_name}' could not be parsed as a number."
        ) from exc
    if not dec.is_finite():
        raise ValueError(
            f"Quotation at index {index}: '{field_name}' must be a finite number."
        )
    return dec


def _to_json_number(value: Decimal) -> int | float:
    """Convert a Decimal to int when integral, otherwise float."""
    if value == value.to_integral_value():
        return int(value)
    return float(value)


def _format_money(amount: Decimal, currency: str) -> str:
    """Format a monetary amount deterministically with thousands separators."""
    if amount == amount.to_integral_value():
        return f"{int(amount):,} {currency}"
    quantized = amount.quantize(_TWO_PLACES, rounding=ROUND_HALF_UP)
    return f"{quantized:,.2f} {currency}"


def _format_years(years: Decimal) -> str:
    """Format warranty duration with proper singular/plural unit."""
    num = _to_json_number(years)
    unit = "year" if years == 1 else "years"
    return f"{num} {unit}"


def _format_days(days: int) -> str:
    """Format lead time in days with proper singular/plural unit."""
    unit = "day" if days == 1 else "days"
    return f"{days} {unit}"


def _join_names(names: Sequence[str]) -> str:
    """Join supplier names cleanly for human-readable summaries."""
    if len(names) == 1:
        return names[0]
    if len(names) == 2:
        return f"{names[0]} and {names[1]}"
    return f"{', '.join(names[:-1])}, and {names[-1]}"


def _validate_quantity(quantity: Any) -> int:
    """Validate that quantity is a strictly positive integer (excluding bool)."""
    if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity <= 0:
        raise ValueError("Quantity must be a positive integer.")
    return quantity


def _validate_quotations(
    quantity: int,
    quotations: Any,
) -> list[_ValidatedQuote]:
    """Validate quotation list schema, types, bounds, duplicates, and currency."""
    if isinstance(quotations, (str, bytes, bytearray)) or not isinstance(
        quotations, Sequence
    ):
        raise ValueError("Quotations must be a non-empty sequence of mappings.")
    if len(quotations) == 0:
        raise ValueError("Quotations list must not be empty.")

    quantity_dec = Decimal(quantity)
    validated: list[_ValidatedQuote] = []
    seen_suppliers: set[str] = set()
    currencies: set[str] = set()

    for idx, raw in enumerate(quotations):
        if not isinstance(raw, Mapping):
            raise ValueError(f"Quotation at index {idx} must be a mapping.")

        missing = [
            field
            for field in REQUIRED_QUOTE_FIELDS
            if field not in raw or raw[field] is None
        ]
        if missing:
            raise ValueError(
                f"Quotation at index {idx} is missing required field(s): "
                f"{', '.join(missing)}."
            )

        raw_supplier = raw["supplier"]
        if not isinstance(raw_supplier, str) or not raw_supplier.strip():
            raise ValueError(
                f"Quotation at index {idx}: 'supplier' must be a non-empty string."
            )
        supplier = raw_supplier.strip()
        supplier_key = supplier.casefold()
        if supplier_key in seen_suppliers:
            raise ValueError(f"Duplicate supplier name detected: '{supplier}'.")
        seen_suppliers.add(supplier_key)

        if "currency" in raw:
            raw_currency = raw["currency"]
            if not isinstance(raw_currency, str) or not raw_currency.strip():
                raise ValueError(
                    f"Quotation at index {idx}: 'currency' must be a non-empty string."
                )
            currency = raw_currency.strip().upper()
        else:
            currency = DEFAULT_CURRENCY
        currencies.add(currency)

        unit_price = _to_decimal(raw["unit_price"], "unit_price", idx)
        if unit_price < 0:
            raise ValueError(
                f"Quotation at index {idx}: 'unit_price' must not be negative."
            )

        raw_delivery = raw["delivery_days"]
        if (
            isinstance(raw_delivery, bool)
            or not isinstance(raw_delivery, int)
            or raw_delivery < 0
        ):
            raise ValueError(
                f"Quotation at index {idx}: 'delivery_days' must be a non-negative integer."
            )

        warranty_years = _to_decimal(raw["warranty_years"], "warranty_years", idx)
        if warranty_years < 0:
            raise ValueError(
                f"Quotation at index {idx}: 'warranty_years' must not be negative."
            )

        total_price = quantity_dec * unit_price
        validated.append(
            _ValidatedQuote(
                supplier=supplier,
                unit_price=unit_price,
                total_price=total_price,
                currency=currency,
                delivery_days=raw_delivery,
                warranty_years=warranty_years,
            )
        )

    if len(currencies) > 1:
        sorted_currencies = ", ".join(sorted(currencies))
        raise ValueError(
            f"All quotations must use the same currency for comparison; "
            f"found: {sorted_currencies}."
        )

    return validated


def _build_trade_offs(
    quotes: Sequence[_ValidatedQuote],
    cheapest_total: Decimal,
    fastest_days: int,
    longest_warranty: Decimal,
    currency: str,
) -> list[dict[str, Any]]:
    """Build deterministic strengths and trade-offs for every supplier."""
    entries: list[dict[str, Any]] = []
    for quote in quotes:
        price_diff = quote.total_price - cheapest_total
        price_pct: Decimal | None = None
        if cheapest_total > 0:
            price_pct = ((price_diff / cheapest_total) * Decimal("100")).quantize(
                _TWO_PLACES, rounding=ROUND_HALF_UP
            )
        delivery_diff = quote.delivery_days - fastest_days
        warranty_diff = longest_warranty - quote.warranty_years

        strengths: list[str] = []
        trade_offs: list[str] = []

        if price_diff == 0:
            strengths.append(
                f"Lowest total price ({_format_money(quote.total_price, currency)})"
            )
        else:
            pct_text = f" (+{price_pct:.2f}%)" if price_pct is not None else ""
            trade_offs.append(
                f"{_format_money(price_diff, currency)}{pct_text} more expensive than cheapest"
            )

        if delivery_diff == 0:
            strengths.append(
                f"Fastest delivery ({_format_days(quote.delivery_days)})"
            )
        else:
            trade_offs.append(
                f"{_format_days(delivery_diff)} slower than fastest delivery"
            )

        if warranty_diff == 0:
            strengths.append(
                f"Longest warranty ({_format_years(quote.warranty_years)})"
            )
        else:
            trade_offs.append(
                f"{_format_years(warranty_diff)} shorter warranty than longest offered"
            )

        entries.append(
            {
                "supplier": quote.supplier,
                "strengths": strengths,
                "trade_offs": trade_offs,
            }
        )
    return entries


def _build_recommendation(
    quotes: Sequence[_ValidatedQuote],
    cheapest_names: list[str],
    fastest_names: list[str],
    warranty_names: list[str],
    cheapest_total: Decimal,
    fastest_days: int,
    longest_warranty: Decimal,
    currency: str,
    trade_off_entries: Sequence[dict[str, Any]],
) -> dict[str, Any]:
    """Generate a transparent, non-binding advisory recommendation."""
    if len(quotes) == 1:
        only = quotes[0]
        summary = (
            f"Only one quotation was provided ({only.supplier}: "
            f"{_format_money(only.total_price, currency)}, "
            f"{_format_days(only.delivery_days)}, "
            f"{_format_years(only.warranty_years)}). "
            "No comparative trade-off is available; human review is required before selection."
        )
        options = [
            {
                "priority": "single_quotation_review",
                "candidates": [only.supplier],
                "rationale": (
                    "Single quote available; collect additional quotes if policy requires "
                    "competitive comparison before human approval."
                ),
            }
        ]
    else:
        summary = (
            f"Cheapest: {_join_names(cheapest_names)} "
            f"({_format_money(cheapest_total, currency)}). "
            f"Fastest delivery: {_join_names(fastest_names)} "
            f"({_format_days(fastest_days)}). "
            f"Longest warranty: {_join_names(warranty_names)} "
            f"({_format_years(longest_warranty)}). "
            "Human review is required to weigh cost, schedule, and warranty trade-offs."
        )
        trade_off_map = {entry["supplier"]: entry for entry in trade_off_entries}

        def _describe_candidates(names: Sequence[str]) -> str:
            parts: list[str] = []
            for name in names:
                items = trade_off_map[name]["trade_offs"]
                if items:
                    parts.append(f"{name} ({'; '.join(items)})")
                else:
                    parts.append(f"{name} (leads or ties across all measured dimensions)")
            return " | ".join(parts)

        options: list[dict[str, Any]] = [
            {
                "priority": "lowest_total_cost",
                "candidates": list(cheapest_names),
                "rationale": (
                    f"Consider {_join_names(cheapest_names)} to minimize total spend at "
                    f"{_format_money(cheapest_total, currency)}. "
                    f"Trade-off: {_describe_candidates(cheapest_names)}."
                ),
            },
            {
                "priority": "fastest_delivery",
                "candidates": list(fastest_names),
                "rationale": (
                    f"Consider {_join_names(fastest_names)} if schedule is critical "
                    f"({_format_days(fastest_days)}). "
                    f"Trade-off: {_describe_candidates(fastest_names)}."
                ),
            },
            {
                "priority": "longest_warranty",
                "candidates": list(warranty_names),
                "rationale": (
                    f"Consider {_join_names(warranty_names)} for maximum warranty coverage "
                    f"({_format_years(longest_warranty)}). "
                    f"Trade-off: {_describe_candidates(warranty_names)}."
                ),
            },
        ]

        highlight_set = set(cheapest_names) | set(fastest_names) | set(warranty_names)
        non_leading = [q.supplier for q in quotes if q.supplier not in highlight_set]
        if non_leading:
            options.append(
                {
                    "priority": "middle_ground_review",
                    "candidates": non_leading,
                    "rationale": (
                        f"{_join_names(non_leading)} does not lead any single metric, "
                        f"but may remain relevant if balanced terms fit operational needs. "
                        f"Trade-off: {_describe_candidates(non_leading)}."
                    ),
                }
            )

    return {
        "status": "requires_human_review",
        "auto_approved": False,
        "selected_supplier": None,
        "calculation_method": "deterministic_python_decimal",
        "summary": summary,
        "options": options,
        "trade_offs": list(trade_off_entries),
        "disclaimer": (
            "Advisory comparison only. This function never approves or selects a supplier; "
            "all financial totals are calculated deterministically in Python, and final "
            "selection must follow human procurement approval."
        ),
    }


def compare_supplier_quotes(
    quantity: int,
    quotations: Sequence[Mapping[str, Any]],
) -> dict[str, Any]:
    """Compare supplier quotations deterministically without auto-approving.

    Args:
        quantity: Positive integer number of units to procure.
        quotations: Non-empty sequence of supplier quote mappings, each requiring
            ``supplier``, ``unit_price``, ``delivery_days``, and ``warranty_years``.
            Optional ``currency`` defaults to ``"INR"``; all quotes must share one
            currency.

    Returns:
        Structured dictionary containing validated quantity, currency, per-supplier
        calculated totals and deltas, highlight leaders (tie-aware), and a
        transparent non-binding recommendation explaining trade-offs.

    Raises:
        ValueError: If quantity or quotation data fails validation.
    """
    validated_quantity = _validate_quantity(quantity)
    quotes = _validate_quotations(validated_quantity, quotations)
    currency = quotes[0].currency

    cheapest_total = min(q.total_price for q in quotes)
    fastest_days = min(q.delivery_days for q in quotes)
    longest_warranty = max(q.warranty_years for q in quotes)

    cheapest_quotes = [q for q in quotes if q.total_price == cheapest_total]
    fastest_quotes = [q for q in quotes if q.delivery_days == fastest_days]
    warranty_quotes = [q for q in quotes if q.warranty_years == longest_warranty]

    cheapest_names = [q.supplier for q in cheapest_quotes]
    fastest_names = [q.supplier for q in fastest_quotes]
    warranty_names = [q.supplier for q in warranty_quotes]

    comparisons: list[dict[str, Any]] = []
    for quote in quotes:
        price_diff = quote.total_price - cheapest_total
        price_pct: float | None = None
        if cheapest_total > 0:
            pct_dec = ((price_diff / cheapest_total) * Decimal("100")).quantize(
                _TWO_PLACES, rounding=ROUND_HALF_UP
            )
            price_pct = float(pct_dec)

        comparisons.append(
            {
                "supplier": quote.supplier,
                "unit_price": _to_json_number(quote.unit_price),
                "quantity": validated_quantity,
                "total_price": _to_json_number(quote.total_price),
                "formatted_total": _format_money(quote.total_price, currency),
                "currency": currency,
                "delivery_days": quote.delivery_days,
                "warranty_years": _to_json_number(quote.warranty_years),
                "price_diff_from_cheapest": _to_json_number(price_diff),
                "price_diff_pct_from_cheapest": price_pct,
                "delivery_diff_days_from_fastest": quote.delivery_days - fastest_days,
                "warranty_diff_years_from_longest": _to_json_number(
                    quote.warranty_years - longest_warranty
                ),
                "flags": {
                    "is_cheapest": quote.total_price == cheapest_total,
                    "is_fastest": quote.delivery_days == fastest_days,
                    "is_longest_warranty": quote.warranty_years == longest_warranty,
                },
            }
        )

    trade_off_entries = _build_trade_offs(
        quotes=quotes,
        cheapest_total=cheapest_total,
        fastest_days=fastest_days,
        longest_warranty=longest_warranty,
        currency=currency,
    )
    recommendation = _build_recommendation(
        quotes=quotes,
        cheapest_names=cheapest_names,
        fastest_names=fastest_names,
        warranty_names=warranty_names,
        cheapest_total=cheapest_total,
        fastest_days=fastest_days,
        longest_warranty=longest_warranty,
        currency=currency,
        trade_off_entries=trade_off_entries,
    )

    return {
        "quantity": validated_quantity,
        "currency": currency,
        "quotation_count": len(quotes),
        "comparisons": comparisons,
        "highlights": {
            "cheapest": {
                "suppliers": cheapest_names,
                "unit_price": _to_json_number(cheapest_quotes[0].unit_price),
                "total_price": _to_json_number(cheapest_total),
                "formatted_total": _format_money(cheapest_total, currency),
                "currency": currency,
            },
            "fastest_delivery": {
                "suppliers": fastest_names,
                "delivery_days": fastest_days,
            },
            "longest_warranty": {
                "suppliers": warranty_names,
                "warranty_years": _to_json_number(longest_warranty),
            },
        },
        "recommendation": recommendation,
    }


def load_supplier_quotes(file_path: str | Path) -> tuple[int, list[dict[str, Any]]]:
    """Load ``(quantity, quotations)`` from a UTF-8 JSON quotation dataset.

    Args:
        file_path: Path to a JSON file containing ``quantity`` and ``quotations``.

    Returns:
        Tuple of ``(quantity, quotations)`` ready for ``compare_supplier_quotes``.

    Raises:
        ValueError: If the JSON root is not an object or lacks required keys.
    """
    path = Path(file_path)
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("Quotation dataset JSON root must be an object.")
    if "quantity" not in data or "quotations" not in data:
        raise ValueError(
            "Quotation dataset JSON must contain 'quantity' and 'quotations' keys."
        )
    quotations = data["quotations"]
    if not isinstance(quotations, list):
        raise ValueError("Quotation dataset 'quotations' field must be a list.")
    return data["quantity"], quotations
