# Supplier Intelligence Module (`app.ai`)

Deterministic supplier quotation comparison for the AI-Powered Enterprise Procurement Platform demo (Phase 1 — zero third-party dependencies, Python 3.13 standard library only).

> **Safety & Integrity Rules:**
> - All financial totals and comparisons are calculated deterministically using Python `Decimal` arithmetic — **never** by an LLM.
> - This module **never** automatically approves or selects a supplier (`auto_approved` is always `False`, `selected_supplier` is always `None`, `status` is always `"requires_human_review"`).

## Owned Files

- `demo/apps/backend/app/ai/__init__.py` — re-exports `compare_supplier_quotes` and `load_supplier_quotes`
- `demo/apps/backend/app/ai/supplier_analysis.py` — validation, deterministic arithmetic, tie-aware highlights, and trade-off explanation
- `demo/apps/backend/app/ai/tests/test_supplier_analysis.py` — `unittest` suite covering the demo dataset, ties, precision, and validation errors
- `demo/data/quotations/supplier_quotes.json` — illustrative demo quotations (80 laptops, 3 suppliers, INR)
- `demo/data/policies/` — illustrative demonstration procurement policies (not real SAP or company policies)

## Public Function Signatures

```python
def compare_supplier_quotes(
    quantity: int,
    quotations: Sequence[Mapping[str, Any]],
) -> dict[str, Any]: ...

def load_supplier_quotes(
    file_path: str | Path,
) -> tuple[int, list[dict[str, Any]]]: ...
```

## Input Format

### `quantity`

- Must be a strictly positive `int` (booleans like `True`/`False`, `0`, negatives, floats, and strings raise `ValueError`).

### `quotations`

- Must be a non-empty sequence (`list` or `tuple`) of mappings (`dict`).
- Strings, bytes, dicts, and empty lists raise `ValueError`.
- Each quotation mapping requires:

| Field | Type & Constraints | Notes |
| --- | --- | --- |
| `supplier` | non-empty `str` (trimmed) | Duplicate names rejected case-insensitively |
| `unit_price` | finite `int \| float \| Decimal >= 0` (no `bool`) | Converted to `Decimal` via `str()` for exact math |
| `delivery_days` | `int >= 0` (no `bool`) | Calendar days to deliver |
| `warranty_years` | finite `int \| float \| Decimal >= 0` (no `bool`) | Supports whole or fractional years (e.g., `1.5`) |
| `currency` | optional non-empty `str` | Defaults to `"INR"` when omitted; if present, cannot be blank/`None`; all quotes must share one currency |

### `load_supplier_quotes(file_path)`

Reads a UTF-8 JSON file whose root is an object containing:
- `"quantity"`: integer quantity
- `"quotations"`: list of quotation objects

Returns `(quantity, quotations)` ready to pass to `compare_supplier_quotes`. Raises `ValueError` if the JSON root is not an object, lacks either key, or `"quotations"` is not a list.

## Calculation Rules

All arithmetic runs on `Decimal` values:

- **`total_price`** = `Decimal(quantity) * Decimal(str(unit_price))`
- **`price_diff_from_cheapest`** = `total_price - min(total_price)`
- **`price_diff_pct_from_cheapest`** = `((price_diff / cheapest_total) * 100)` rounded half-up to 2 decimal places (`None` when `cheapest_total == 0` to avoid division by zero)
- **`delivery_diff_days_from_fastest`** = `delivery_days - min(delivery_days)`
- **`warranty_diff_years_from_longest`** = `warranty_years - max(warranty_years)` (`0` for tied leaders, negative otherwise)
- **Numeric serialization:** whole `Decimal` values are emitted as `int`; fractional values are emitted as `float` so results serialize cleanly to JSON.
- **`formatted_total`:** whole amounts formatted with thousands separators (`4,400,000 INR`); fractional amounts formatted to 2 decimal places (`ROUND_HALF_UP`).
- **Ties:** `highlights.cheapest.suppliers`, `highlights.fastest_delivery.suppliers`, and `highlights.longest_warranty.suppliers` are always lists so every tied leader is reported (never hidden).
- **Immutability:** caller input lists and dictionaries are never mutated.

## Output Format (Verified Demo Output)

Running `compare_supplier_quotes` on `demo/data/quotations/supplier_quotes.json` (`quantity = 80`) produces:

```json
{
  "quantity": 80,
  "currency": "INR",
  "quotation_count": 3,
  "comparisons": [
    {
      "supplier": "Supplier A",
      "unit_price": 55000,
      "quantity": 80,
      "total_price": 4400000,
      "formatted_total": "4,400,000 INR",
      "currency": "INR",
      "delivery_days": 15,
      "warranty_years": 2,
      "price_diff_from_cheapest": 240000,
      "price_diff_pct_from_cheapest": 5.77,
      "delivery_diff_days_from_fastest": 5,
      "warranty_diff_years_from_longest": -1,
      "flags": {
        "is_cheapest": false,
        "is_fastest": false,
        "is_longest_warranty": false
      }
    },
    {
      "supplier": "Supplier B",
      "unit_price": 52000,
      "quantity": 80,
      "total_price": 4160000,
      "formatted_total": "4,160,000 INR",
      "currency": "INR",
      "delivery_days": 25,
      "warranty_years": 3,
      "price_diff_from_cheapest": 0,
      "price_diff_pct_from_cheapest": 0.0,
      "delivery_diff_days_from_fastest": 15,
      "warranty_diff_years_from_longest": 0,
      "flags": {
        "is_cheapest": true,
        "is_fastest": false,
        "is_longest_warranty": true
      }
    },
    {
      "supplier": "Supplier C",
      "unit_price": 58000,
      "quantity": 80,
      "total_price": 4640000,
      "formatted_total": "4,640,000 INR",
      "currency": "INR",
      "delivery_days": 10,
      "warranty_years": 3,
      "price_diff_from_cheapest": 480000,
      "price_diff_pct_from_cheapest": 11.54,
      "delivery_diff_days_from_fastest": 0,
      "warranty_diff_years_from_longest": 0,
      "flags": {
        "is_cheapest": false,
        "is_fastest": true,
        "is_longest_warranty": true
      }
    }
  ],
  "highlights": {
    "cheapest": {
      "suppliers": ["Supplier B"],
      "unit_price": 52000,
      "total_price": 4160000,
      "formatted_total": "4,160,000 INR",
      "currency": "INR"
    },
    "fastest_delivery": {
      "suppliers": ["Supplier C"],
      "delivery_days": 10
    },
    "longest_warranty": {
      "suppliers": ["Supplier B", "Supplier C"],
      "warranty_years": 3
    }
  },
  "recommendation": {
    "status": "requires_human_review",
    "auto_approved": false,
    "selected_supplier": null,
    "calculation_method": "deterministic_python_decimal",
    "summary": "Cheapest: Supplier B (4,160,000 INR). Fastest delivery: Supplier C (10 days). Longest warranty: Supplier B and Supplier C (3 years). Human review is required to weigh cost, schedule, and warranty trade-offs.",
    "options": [
      {
        "priority": "lowest_total_cost",
        "candidates": ["Supplier B"],
        "rationale": "Consider Supplier B to minimize total spend at 4,160,000 INR. Trade-off: Supplier B (15 days slower than fastest delivery)."
      },
      {
        "priority": "fastest_delivery",
        "candidates": ["Supplier C"],
        "rationale": "Consider Supplier C if schedule is critical (10 days). Trade-off: Supplier C (480,000 INR (+11.54%) more expensive than cheapest)."
      },
      {
        "priority": "longest_warranty",
        "candidates": ["Supplier B", "Supplier C"],
        "rationale": "Consider Supplier B and Supplier C for maximum warranty coverage (3 years). Trade-off: Supplier B (15 days slower than fastest delivery) | Supplier C (480,000 INR (+11.54%) more expensive than cheapest)."
      },
      {
        "priority": "middle_ground_review",
        "candidates": ["Supplier A"],
        "rationale": "Supplier A does not lead any single metric, but may remain relevant if balanced terms fit operational needs. Trade-off: Supplier A (240,000 INR (+5.77%) more expensive than cheapest; 5 days slower than fastest delivery; 1 year shorter warranty than longest offered)."
      }
    ],
    "trade_offs": [
      {
        "supplier": "Supplier A",
        "strengths": [],
        "trade_offs": [
          "240,000 INR (+5.77%) more expensive than cheapest",
          "5 days slower than fastest delivery",
          "1 year shorter warranty than longest offered"
        ]
      },
      {
        "supplier": "Supplier B",
        "strengths": [
          "Lowest total price (4,160,000 INR)",
          "Longest warranty (3 years)"
        ],
        "trade_offs": [
          "15 days slower than fastest delivery"
        ]
      },
      {
        "supplier": "Supplier C",
        "strengths": [
          "Fastest delivery (10 days)",
          "Longest warranty (3 years)"
        ],
        "trade_offs": [
          "480,000 INR (+11.54%) more expensive than cheapest"
        ]
      }
    ],
    "disclaimer": "Advisory comparison only. This function never approves or selects a supplier; all financial totals are calculated deterministically in Python, and final selection must follow human procurement approval."
  }
}
```

## Integration Guide for Member 2 (Backend API)

Member 2 can call this module directly from `demo/apps/backend/` without adding any packages:

```python
from app.ai import compare_supplier_quotes, load_supplier_quotes

# Option 1: From in-memory request data (e.g., validated API payload)
result = compare_supplier_quotes(
    quantity=80,
    quotations=[
        {"supplier": "Supplier A", "unit_price": 55000, "currency": "INR", "delivery_days": 15, "warranty_years": 2},
        {"supplier": "Supplier B", "unit_price": 52000, "currency": "INR", "delivery_days": 25, "warranty_years": 3},
        {"supplier": "Supplier C", "unit_price": 58000, "currency": "INR", "delivery_days": 10, "warranty_years": 3},
    ],
)

# Option 2: From the demo JSON dataset
quantity, quotations = load_supplier_quotes("../../data/quotations/supplier_quotes.json")
result = compare_supplier_quotes(quantity, quotations)
```

Catch `ValueError` in the API layer and map it to HTTP `400` / `422` with the message string. Remember to pass the deterministic `result` directly to clients and **never** ask an LLM to recompute `total_price` or deltas.

## Running Tests

From `demo/apps/backend/` in Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
python -m unittest discover -s app/ai/tests -v
```

To inspect the demo comparison JSON from `demo/apps/backend/`:

```powershell
python -c "import json; from app.ai import compare_supplier_quotes, load_supplier_quotes; qty, quotes = load_supplier_quotes('../../data/quotations/supplier_quotes.json'); print(json.dumps(compare_supplier_quotes(qty, quotes), indent=2))"
```
