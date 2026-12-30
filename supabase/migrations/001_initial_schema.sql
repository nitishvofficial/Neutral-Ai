-- 001_initial_schema.sql
-- Supabase PostgreSQL schema for Neutral-Ai Procurement Platform

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('employee', 'finance', 'management', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS procurement_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    requester_id UUID NOT NULL REFERENCES user_profiles(id),
    item_name TEXT NOT NULL,
    material_code TEXT NOT NULL,
    requested_quantity INTEGER NOT NULL CHECK (requested_quantity > 0),
    available_inventory INTEGER NOT NULL DEFAULT 0,
    shortage_quantity INTEGER NOT NULL DEFAULT 0,
    justification TEXT,
    cost_center TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
        status IN ('PENDING_APPROVAL', 'FINANCE_APPROVED', 'APPROVED', 'REJECTED', 'PR_CREATED', 'ERP_FAILED')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID REFERENCES procurement_requests(id) ON DELETE CASCADE,
    material_code TEXT NOT NULL,
    available_quantity INTEGER NOT NULL,
    warehouse TEXT NOT NULL,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supplier_quotations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES procurement_requests(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    lead_time_days INTEGER NOT NULL,
    ai_score NUMERIC(4, 3),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS supplier_selections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID UNIQUE NOT NULL REFERENCES procurement_requests(id) ON DELETE CASCADE,
    supplier_id TEXT NOT NULL,
    supplier_name TEXT NOT NULL,
    selected_by UUID REFERENCES user_profiles(id),
    selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS approvals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES procurement_requests(id) ON DELETE CASCADE,
    approval_type TEXT NOT NULL CHECK (approval_type IN ('finance', 'management')),
    approver_id UUID NOT NULL REFERENCES user_profiles(id),
    decision TEXT NOT NULL CHECK (decision IN ('APPROVED', 'REJECTED')),
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (request_id, approval_type)
);

CREATE TABLE IF NOT EXISTS erp_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES procurement_requests(id) ON DELETE CASCADE,
    idempotency_key TEXT UNIQUE NOT NULL,
    transaction_id TEXT UNIQUE NOT NULL,
    erp_system TEXT NOT NULL DEFAULT 'MOCK_SAP',
    status TEXT NOT NULL CHECK (status IN ('CREATED', 'VERIFIED', 'FAILED')),
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id UUID REFERENCES user_profiles(id),
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
