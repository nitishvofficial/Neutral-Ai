-- 002_pgvector_chunks.sql
-- Adds supplier quotation attributes and policy document vector storage.

-- 1. Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Extend supplier quotations
-- Existing records remain NULL until their actual values are populated.
ALTER TABLE public.supplier_quotations
    ADD COLUMN IF NOT EXISTS currency TEXT,
    ADD COLUMN IF NOT EXISTS warranty_years INTEGER;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'supplier_quotations_currency_check'
    ) THEN
        ALTER TABLE public.supplier_quotations
            ADD CONSTRAINT supplier_quotations_currency_check
            CHECK (
                currency IS NULL
                OR currency ~ '^[A-Z]{3}$'
            );
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'supplier_quotations_warranty_check'
    ) THEN
        ALTER TABLE public.supplier_quotations
            ADD CONSTRAINT supplier_quotations_warranty_check
            CHECK (
                warranty_years IS NULL
                OR warranty_years >= 0
            );
    END IF;
END $$;

-- 3. Store embedded procurement policy chunks
CREATE TABLE IF NOT EXISTS public.policy_chunks (
    chunk_id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    document_name TEXT NOT NULL,
    chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
    section TEXT NOT NULL,
    content TEXT NOT NULL,
    source_path TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding VECTOR(768) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT policy_chunks_document_index_unique
        UNIQUE (document_id, chunk_index)
);

-- 4. Retrieval/filtering support
CREATE INDEX IF NOT EXISTS idx_policy_chunks_document_id
    ON public.policy_chunks (document_id);

-- 5. Keep updated_at current when a chunk is updated
CREATE OR REPLACE FUNCTION public.set_policy_chunk_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_policy_chunks_updated_at
    ON public.policy_chunks;

CREATE TRIGGER trg_policy_chunks_updated_at
BEFORE UPDATE ON public.policy_chunks
FOR EACH ROW
EXECUTE FUNCTION public.set_policy_chunk_updated_at();
