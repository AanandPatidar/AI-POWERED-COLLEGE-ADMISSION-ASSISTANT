-- ============================================================================
-- Acropolis Institute of Technology and Research (AITR) - RAG Knowledge Base
-- Initial Supabase PostgreSQL + pgvector + Storage Migration
-- ============================================================================

-- 1. Enable pgvector extension for semantic similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Documents metadata table
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    storage_path TEXT NOT NULL,
    upload_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    processing_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (processing_status IN ('pending', 'processing', 'processed', 'failed')),
    chunk_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT
);

-- 3. Document chunks + embeddings table
-- Uses 768 dimensions (compatible with gemini-embedding-001 via Matryoshka truncation)
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    page_number INTEGER NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding VECTOR(768) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Indexes for fast filtering and vector similarity search
CREATE INDEX IF NOT EXISTS idx_documents_status
    ON public.documents(processing_status);

CREATE INDEX IF NOT EXISTS idx_documents_upload_timestamp
    ON public.documents(upload_timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id
    ON public.document_chunks(document_id);

CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding_hnsw
    ON public.document_chunks
    USING hnsw (embedding vector_cosine_ops);

-- 5. Updated-at trigger for documents
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 6. Vector similarity search RPC function
-- Joins with documents so only 'processed' documents are returned
CREATE OR REPLACE FUNCTION public.match_document_chunks(
    query_embedding VECTOR(768),
    match_threshold FLOAT DEFAULT 0.45,
    match_count INT DEFAULT 6
)
RETURNS TABLE (
    id UUID,
    document_id UUID,
    filename TEXT,
    content TEXT,
    page_number INT,
    chunk_index INT,
    metadata JSONB,
    similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        dc.id,
        dc.document_id,
        d.filename,
        dc.content,
        dc.page_number,
        dc.chunk_index,
        dc.metadata,
        1 - (dc.embedding <=> query_embedding) AS similarity
    FROM public.document_chunks dc
    INNER JOIN public.documents d ON d.id = dc.document_id
    WHERE d.processing_status = 'processed'
      AND 1 - (dc.embedding <=> query_embedding) >= match_threshold
    ORDER BY dc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- 7. Supabase Storage bucket for original PDFs (private bucket, accessed via backend service role)
INSERT INTO storage.buckets (id, name, public)
VALUES ('college-documents', 'college-documents', false)
ON CONFLICT (id) DO NOTHING;
