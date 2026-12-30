# Database Schema

Supabase PostgreSQL schema for the Enterprise Sourcing & Procurement Platform.

## Tables
1. `user_profiles`: Stores user roles (`employee`, `finance`, `management`, `admin`) linked to `auth.users`.
2. `procurement_requests`: Core request lifecycle, requested quantity, available inventory, and calculated shortage.
3. `inventory_snapshots`: Point-in-time mock ERP inventory lookups.
4. `supplier_quotations`: Supplier quotes linked to a procurement request.
5. `supplier_selections`: Selected supplier for a request.
6. `approvals`: Finance and Management approval decisions and comments.
7. `erp_transactions`: Simulated SAP purchase requisition records with `idempotency_key` unique constraint.
8. `audit_events`: Append-only audit trail of all state transitions, approvals, and ERP calls.

See [001_initial_schema.sql](file:///c:/Users/motur/Neutral-Ai/supabase/migrations/001_initial_schema.sql) for the full DDL.
