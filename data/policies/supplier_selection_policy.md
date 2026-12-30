# Supplier Selection Policy (Demonstration Policy)

> **DEMONSTRATION NOTICE:** This document is an illustrative demonstration policy created solely for the AI-Powered Enterprise Procurement Platform demo. It is **not** an actual SAP policy, legal directive, or real company policy. Every numeric rule, count, and comparison guideline below is marked as an **[Illustrative Demo Rule]**.

## 1. Purpose and Scope

This demonstration policy describes how supplier quotations should be collected, normalized, compared, and reviewed prior to a human supplier-selection decision.

## 2. Quotation Collection Requirements

- **Competitive comparison [Illustrative Demo Rule]:** For demonstration purchases, collect multiple independent supplier quotations where practical (this demo uses three illustrative quotations: Supplier A, Supplier B, and Supplier C).
- **Same-basis comparison:** All quotations compared side-by-side must cover the **exact same item specification**, **same unit quantity**, and **same currency** (or be explicitly converted outside this demo module using a recorded FX rate before comparison).
- **Required quotation fields:**
  - Supplier name / identifier
  - Unit price (non-negative numeric value)
  - Currency code (for example, `INR`)
  - Delivery lead time in calendar days
  - Warranty duration in years
- **Unique suppliers:** Duplicate entries for the same supplier must be deduplicated or rejected before comparison.

## 3. Financial Calculation Integrity

- **Deterministic arithmetic only:** Total prices (`quantity × unit_price`), price differences, and percentage differences **must** be computed deterministically in application code (such as `Decimal` arithmetic in Python).
- **No LLM math:** Large language models may **not** calculate, round, adjust, or fabricate quotation prices, savings, or order totals.
- **Input validation:** Missing fields, empty quotation lists, non-positive quantities, negative prices, or mixed currencies must halt comparison with an explicit validation error rather than guessing defaults.

## 4. Supplier Evaluation Criteria

Evaluation considers multiple trade-offs rather than price alone:

1. **Total quoted price:** Primary cost indicator, including delta from the lowest total quote.
2. **Delivery lead time:** Number of days required to fulfill the order, including delta from the fastest quote.
3. **Warranty duration:** Years of coverage offered, including ties when multiple suppliers match the longest duration.
4. **Operational fit [Illustrative Demo Rule]:** Factors such as historical reliability, service-level responsiveness, and compliance status are reviewed manually by human evaluators outside the deterministic quote calculation.

> **No Automatic Selection:** The lowest-priced supplier is **not** automatically approved or selected, nor is the fastest or longest-warranty supplier. Reviewers must weigh trade-offs explicitly (for example, paying more for faster delivery, or waiting longer to save cost and retain longer warranty coverage).

## 5. Fairness and Conflict of Interest [Illustrative Demo Rule]

- Evaluators must disclose any actual or perceived conflict of interest with a quoted supplier.
- All competing suppliers should receive the same specification brief and deadline during quotation collection.
- Supplier quotations must not be altered after submission; revised offers must be recorded as a new versioned quotation.

## 6. Documentation and Audit Requirements

Each selection review record should capture:

- Snapshot of all evaluated quotations and their currencies.
- Deterministic comparison output showing cheapest, fastest, and longest-warranty suppliers (including ties).
- Explicit summary of trade-offs between cost, delivery, and warranty.
- Written justification whenever the human reviewer recommends a supplier other than the lowest total price.
- Reviewer identity, timestamp, and final human approval reference (per `procurement_approval_policy.md`).

## 7. Related Demonstration Policies

- `procurement_approval_policy.md`
- `delivery_and_warranty_policy.md`
