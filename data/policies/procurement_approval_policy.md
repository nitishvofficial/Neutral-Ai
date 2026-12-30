# Procurement Approval Policy (Demonstration Policy)

> **DEMONSTRATION NOTICE:** This document is an illustrative demonstration policy created solely for the AI-Powered Enterprise Procurement Platform demo. It is **not** an actual SAP policy, legal directive, or real company policy. Every approval tier, role label, timeline, and numeric threshold below is marked as an **[Illustrative Demo Rule]**.

## 1. Purpose and Scope

This demonstration policy defines an example workflow for submitting, reviewing, approving, and auditing internal procurement requests before a purchase order is issued.

## 2. Procurement Request Requirements

Every procurement request submitted for review must include:

- **Requester details:** Name, department, and contact email.
- **Item description:** Clear technical specification and category (for example, laptop hardware requirements).
- **Quantity:** Exact positive integer count of units requested.
- **Business justification:** Reason for the purchase and operational impact if delayed.
- **Budget reference:** Illustrative cost center or project budget code.
- **Required-by date:** Target delivery window.
- **Supporting quotations:** Standardized supplier quotations matching the requested specification and quantity (see `supplier_selection_policy.md`).

Requests missing mandatory fields must be returned to the requester for completion before approval review begins.

## 3. Approval Responsibilities [Illustrative Demo Rules]

Approval responsibilities in this demo are organized into illustrative tiers based on total quoted value calculated deterministically by software (never estimated by an LLM):

- **Tier 1 — Team Lead / Department Manager [Illustrative Demo Rule]:** Reviews operational necessity and confirms budget code for routine, low-value demo requests (for example, orders below an organization-configured Tier 1 threshold).
- **Tier 2 — Department Head + Procurement Reviewer [Illustrative Demo Rule]:** Reviews multi-quote comparison, delivery feasibility, and warranty terms for medium-value demo requests above the Tier 1 threshold.
- **Tier 3 — Finance Lead + Executive Approver [Illustrative Demo Rule]:** Reviews total budget impact, trade-off justification, and compliance records for high-value demo requests above the Tier 2 threshold (no real corporate monetary cutoffs are hardcoded in this demo policy).

> **Human-in-the-Loop Requirement:** Automated analysis or AI assistants may summarize policy text and highlight supplier trade-offs, but they **must never** approve a purchase request, bypass an approval tier, or finalize supplier selection.

## 4. Separation of Duties [Illustrative Demo Rule]

To reduce procurement risk in the demonstration workflow:

- The **requester** must not act as the final **approver** for the same request.
- The **person evaluating quotations** should be distinct from the **person issuing the purchase order**, where staffing allows.
- No single user should be able to modify a submitted quotation total and approve the request without an audit record.

## 5. Exception and Urgent Requests [Illustrative Demo Rule]

Urgent requests that cannot wait for standard review windows must include:

- Written explanation of the operational urgency.
- Documentation of why fewer quotes or expedited delivery costs are being requested.
- Explicit sign-off from the designated higher-tier human approver before commitment.

## 6. Documentation and Audit Requirements

For every procurement request, the system or team should retain:

- Original request record and any revisions.
- All supplier quotations collected (unchanged source records plus normalized comparison output).
- Deterministic calculation breakdown showing `quantity × unit_price` for each quote.
- Written rationale explaining why the chosen supplier was preferred (especially if not the lowest total price).
- Approver identity, decision (`approved`, `rejected`, or `returned`), comments, and UTC timestamp.
- **Retention period [Illustrative Demo Rule]:** Example demo records reference keeping audit artifacts in an append-only archive according to the organization's configured retention policy.

## 7. Related Demonstration Policies

- `supplier_selection_policy.md`
- `delivery_and_warranty_policy.md`
