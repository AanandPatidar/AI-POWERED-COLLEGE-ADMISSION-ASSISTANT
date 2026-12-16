import json
import logging
import random
import re
import threading
import time
import uuid
from collections import deque
from typing import Any, Callable

import httpx
from google import genai
from google.genai import types

from app.config import get_settings
from app.services.pdf_processor import extract_and_chunk_pdf
from app.services.supabase_client import get_supabase_client

logger = logging.getLogger(__name__)

_gemini_client: genai.Client | None = None

GREETING_PATTERNS = re.compile(
    r"^\s*(hi|hello|hey|hii+|good\s*(morning|afternoon|evening)|namaste|thanks|thank\s*you|bye|goodbye|who\s+are\s+you|help)\s*[!?.]*\s*$",
    re.IGNORECASE,
)

AITR_CONTACT_FALLBACK = (
    "This information is currently unavailable. "
    "For accurate and up-to-date details, please contact the Acropolis Institute of Technology and Research "
    "Admissions / Administration Office:\n\n"
    "- **Admissions Email:** admission@acropolis.in\n"
    "- **General Inquiries:** info@acropolis.in\n"
    "- **Phone:** 0731-4730000, 0731-4730001\n"
    "- **Campus:** Bypass Road, Manglia Square, Manglaya Sadak, Indore (M.P.) - 453771"
)


def _clean_user_response(text: str) -> str:
    """Strip any accidental document attribution, filenames, page numbers, or citation blocks."""
    cleaned = text.strip()
    # Remove trailing Sources / References sections if generated
    cleaned = re.sub(
        r"\n{1,2}(?:\*\*)?(?:Sources?|References?)(?:\*\*)?:[\s\S]*$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    # Remove inline parenthetical/bracketed source or page citations
    cleaned = re.sub(
        r"\s*[\(\[]\s*(?:Source|Sources|Ref|Reference|Page|Pages|p\.)\s*:?[^)\]]*[\)\]]",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\s*[\(\[][^)\]]*\.pdf[^)\]]*[\)\]]",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    # Remove leading meta-phrases referring to documents/PDFs/sources
    lead_patterns = [
        r"^(?:based on|according to|from|as mentioned in|as stated in|per)\s+"
        r"(?:the\s+)?(?:provided|uploaded|available|given|attached|retrieved)?\s*"
        r"(?:documents?|pdfs?|files?|sources?|excerpts?|brochures?|context|text|knowledge base)\s*[,:\-–—]?\s*",
    ]
    for pat in lead_patterns:
        cleaned = re.sub(pat, "", cleaned, flags=re.IGNORECASE).strip()

    # Clean up extra spaces before punctuation or multiple blank lines
    cleaned = re.sub(r"[ \t]+([.,;:])", r"\1", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    if cleaned and cleaned[0].islower():
        cleaned = cleaned[0].upper() + cleaned[1:]
    return cleaned


def get_gemini_client() -> genai.Client:
    """Return a singleton Google GenAI client."""
    global _gemini_client
    if _gemini_client is None:
        settings = get_settings()
        if not settings.gemini_api_key:
            raise RuntimeError(
                "Gemini API is not configured. Set GEMINI_API_KEY in backend/.env."
            )
        _gemini_client = genai.Client(api_key=settings.gemini_api_key)
    return _gemini_client


def _sanitize_filename(filename: str) -> str:
    base = filename.strip().replace("\\", "/").split("/")[-1]
    return re.sub(r"[^a-zA-Z0-9._-]", "_", base) or "document.pdf"


class _EmbeddingRateLimiter:
    """Thread-safe sliding-window rate limiter for Gemini embedding requests."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._timestamps: deque[float] = deque()

    def acquire(self, item_count: int, max_per_minute: int) -> None:
        if max_per_minute <= 0 or item_count <= 0:
            return
        while True:
            with self._lock:
                now = time.monotonic()
                cutoff = now - 60.0
                while self._timestamps and self._timestamps[0] <= cutoff:
                    self._timestamps.popleft()

                if len(self._timestamps) + item_count <= max_per_minute or not self._timestamps:
                    for _ in range(item_count):
                        self._timestamps.append(now)
                    return

                sleep_for = (self._timestamps[0] + 60.0) - now + 0.25

            time.sleep(max(0.25, sleep_for))


_embedding_rate_limiter = _EmbeddingRateLimiter()
_progress_lock = threading.Lock()
_processing_progress: dict[str, dict[str, Any]] = {}


def _update_progress(doc_id: str, **fields: Any) -> None:
    with _progress_lock:
        current = _processing_progress.get(doc_id, {})
        current.update(fields)
        _processing_progress[doc_id] = current


def get_document_progress(doc_id: str) -> dict[str, Any] | None:
    with _progress_lock:
        info = _processing_progress.get(doc_id)
        return dict(info) if info else None


def _is_retryable_embedding_error(exc: Exception) -> bool:
    if isinstance(exc, (httpx.TimeoutException, httpx.RequestError, TimeoutError, ConnectionError)):
        return True
    status_code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    if status_code in (429, 500, 502, 503, 504):
        return True
    msg = str(exc).upper()
    return any(
        token in msg
        for token in (
            "429",
            "RESOURCE_EXHAUSTED",
            "RATE_LIMIT",
            "503",
            "UNAVAILABLE",
            "502",
            "504",
            "TIMED OUT",
            "TIMEOUT",
            "TEMPORARY FAILURE",
        )
    )


def _extract_retry_delay_seconds(exc: Exception) -> float | None:
    msg = str(exc)
    patterns = [
        r"retry\s+in\s+([0-9]+(?:\.[0-9]+)?)s",
        r"retryDelay[\"'\s:]+([0-9]+(?:\.[0-9]+)?)s",
        r"seconds[\"'\s:]+([0-9]+)",
    ]
    for pat in patterns:
        match = re.search(pat, msg, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1))
                if 0 < val <= 120:
                    return val
            except ValueError:
                pass
    return None


def _embed_batch_with_retry(
    client: genai.Client,
    model: str,
    batch: list[str],
    task_type: str,
    dimensions: int,
    rpm_limit: int,
    max_retries: int,
    status_callback: Callable[[str | None], None] | None = None,
) -> list[list[float]]:
    """Embed a single batch with rate limiting, 429 retryDelay handling, and backoff."""
    last_exc: Exception | None = None

    for attempt in range(max_retries + 1):
        _embedding_rate_limiter.acquire(len(batch), rpm_limit)
        try:
            response = client.models.embed_content(
                model=model,
                contents=batch,
                config=types.EmbedContentConfig(
                    task_type=task_type,
                    output_dimensionality=dimensions,
                ),
            )
            if status_callback:
                status_callback(None)
            return [list(emb.values) for emb in response.embeddings]
        except Exception as exc:
            last_exc = exc
            if not _is_retryable_embedding_error(exc) or attempt >= max_retries:
                raise

            server_delay = _extract_retry_delay_seconds(exc)
            if server_delay is not None:
                wait_seconds = server_delay + random.uniform(0.5, 2.0)
            else:
                wait_seconds = min(65.0, (2.0 ** (attempt + 1))) + random.uniform(0.5, 2.5)

            retry_msg = (
                f"Rate limit or temporary error; retrying in {wait_seconds:.1f}s "
                f"(attempt {attempt + 1}/{max_retries})"
            )
            logger.warning("%s | %s", retry_msg, type(exc).__name__)
            if status_callback:
                status_callback(retry_msg)
            time.sleep(wait_seconds)

    if last_exc is not None:
        raise last_exc
    return []


def generate_embeddings(
    texts: list[str],
    task_type: str = "RETRIEVAL_DOCUMENT",
    status_callback: Callable[[str | None], None] | None = None,
) -> list[list[float]]:
    """Generate normalized embeddings using Gemini embedding model in rate-limited batches."""
    if not texts:
        return []

    settings = get_settings()
    client = get_gemini_client()
    all_embeddings: list[list[float]] = []
    batch_size = max(1, settings.embedding_batch_size)

    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        batch_vectors = _embed_batch_with_retry(
            client=client,
            model=settings.gemini_embedding_model,
            batch=batch,
            task_type=task_type,
            dimensions=settings.embedding_dimensions,
            rpm_limit=settings.embedding_rpm_limit,
            max_retries=settings.embedding_max_retries,
            status_callback=status_callback,
        )
        all_embeddings.extend(batch_vectors)

    return all_embeddings


def _store_chunks_and_embeddings(
    supabase: Any,
    doc_id: str,
    file_bytes: bytes,
    filename: str,
) -> int:
    """Extract PDF chunks, skip already-stored chunks (resume-safe), and persist batches incrementally."""
    settings = get_settings()
    chunks = extract_and_chunk_pdf(
        pdf_bytes=file_bytes,
        filename=filename,
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )

    total_chunks = len(chunks)
    existing_res = (
        supabase.table("document_chunks")
        .select("chunk_index")
        .eq("document_id", doc_id)
        .execute()
    )
    existing_indices = {int(row["chunk_index"]) for row in (existing_res.data or [])}
    completed_count = len(existing_indices)

    pending_chunks = [c for c in chunks if c.chunk_index not in existing_indices]
    _update_progress(
        doc_id,
        total_chunks=total_chunks,
        completed_chunks=completed_count,
        failed_chunks=0,
        retry_status=None,
    )

    if not pending_chunks:
        return completed_count

    batch_size = max(1, settings.embedding_batch_size)
    for i in range(0, len(pending_chunks), batch_size):
        batch_chunks = pending_chunks[i : i + batch_size]
        batch_texts = [c.content for c in batch_chunks]

        try:
            vectors = generate_embeddings(
                batch_texts,
                task_type="RETRIEVAL_DOCUMENT",
                status_callback=lambda msg: _update_progress(doc_id, retry_status=msg),
            )
        except Exception:
            _update_progress(
                doc_id,
                total_chunks=total_chunks,
                completed_chunks=completed_count,
                failed_chunks=max(0, total_chunks - completed_count),
                retry_status=None,
            )
            raise

        rows = [
            {
                "document_id": doc_id,
                "chunk_index": chunk.chunk_index,
                "content": chunk.content,
                "page_number": chunk.page_number,
                "metadata": chunk.metadata,
                "embedding": vector,
            }
            for chunk, vector in zip(batch_chunks, vectors)
        ]

        supabase.table("document_chunks").insert(rows).execute()
        completed_count += len(rows)

        supabase.table("documents").update({"chunk_count": completed_count}).eq("id", doc_id).execute()
        _update_progress(
            doc_id,
            total_chunks=total_chunks,
            completed_chunks=completed_count,
            failed_chunks=0,
            retry_status=None,
        )

    return completed_count


def process_document_background(doc_id: str, file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Process or resume chunk embeddings for a document without deleting already-saved chunks on failure."""
    supabase = get_supabase_client()
    try:
        chunk_count = _store_chunks_and_embeddings(supabase, doc_id, file_bytes, filename)
        updated = (
            supabase.table("documents")
            .update(
                {
                    "processing_status": "processed",
                    "chunk_count": chunk_count,
                    "error_message": None,
                }
            )
            .eq("id", doc_id)
            .execute()
        )
        _update_progress(
            doc_id,
            total_chunks=chunk_count,
            completed_chunks=chunk_count,
            failed_chunks=0,
            retry_status=None,
        )
        return updated.data[0]
    except Exception as exc:
        logger.exception("Failed to process PDF %s (%s)", filename, doc_id)
        # Preserve already-generated chunks so resume can continue without regenerating them
        existing_res = (
            supabase.table("document_chunks")
            .select("id", count="exact")
            .eq("document_id", doc_id)
            .execute()
        )
        saved_chunks = int(existing_res.count or 0)
        prog = get_document_progress(doc_id) or {}
        total_chunks = int(prog.get("total_chunks") or saved_chunks)
        _update_progress(
            doc_id,
            total_chunks=total_chunks,
            completed_chunks=saved_chunks,
            failed_chunks=max(0, total_chunks - saved_chunks),
            retry_status=None,
        )
        failed = (
            supabase.table("documents")
            .update(
                {
                    "processing_status": "failed",
                    "chunk_count": saved_chunks,
                    "error_message": str(exc)[:1000],
                }
            )
            .eq("id", doc_id)
            .execute()
        )
        return (
            failed.data[0]
            if failed.data
            else {
                "id": doc_id,
                "filename": filename,
                "processing_status": "failed",
                "chunk_count": saved_chunks,
                "error_message": str(exc),
            }
        )


def prepare_upload_document(file_bytes: bytes, filename: str) -> tuple[dict[str, Any], bool]:
    """Upload PDF to Storage and create/reuse document metadata without creating duplicate failed records."""
    settings = get_settings()
    supabase = get_supabase_client()

    # If a failed record with the exact same filename and size exists, reuse it to resume cleanly
    existing = (
        supabase.table("documents")
        .select("*")
        .eq("filename", filename)
        .eq("file_size", len(file_bytes))
        .eq("processing_status", "failed")
        .order("upload_timestamp", desc=True)
        .limit(1)
        .execute()
    )
    if existing.data:
        doc = existing.data[0]
        doc_id = doc["id"]
        storage_path = doc["storage_path"]
        supabase.storage.from_(settings.supabase_storage_bucket).upload(
            path=storage_path,
            file=file_bytes,
            file_options={"content-type": "application/pdf", "upsert": "true"},
        )
        updated = (
            supabase.table("documents")
            .update({"processing_status": "processing", "error_message": None})
            .eq("id", doc_id)
            .execute()
        )
        _update_progress(doc_id, completed_chunks=int(doc.get("chunk_count") or 0), failed_chunks=0, retry_status=None)
        return updated.data[0], True

    safe_name = _sanitize_filename(filename)
    doc_id = str(uuid.uuid4())
    storage_path = f"pdfs/{doc_id}/{safe_name}"

    doc_record = {
        "id": doc_id,
        "filename": filename,
        "file_size": len(file_bytes),
        "storage_path": storage_path,
        "processing_status": "processing",
        "chunk_count": 0,
        "error_message": None,
    }
    supabase.table("documents").insert(doc_record).execute()

    try:
        supabase.storage.from_(settings.supabase_storage_bucket).upload(
            path=storage_path,
            file=file_bytes,
            file_options={"content-type": "application/pdf", "upsert": "true"},
        )
    except Exception as exc:
        supabase.table("documents").update(
            {"processing_status": "failed", "error_message": str(exc)[:1000]}
        ).eq("id", doc_id).execute()
        raise

    _update_progress(doc_id, total_chunks=0, completed_chunks=0, failed_chunks=0, retry_status=None)
    return doc_record, False


def prepare_replace_document(doc_id: str, file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Replace PDF in Storage, remove old chunks, and mark document as processing."""
    settings = get_settings()
    supabase = get_supabase_client()

    existing = supabase.table("documents").select("*").eq("id", doc_id).execute()
    if not existing.data:
        raise ValueError(f"Document '{doc_id}' not found.")

    old_doc = existing.data[0]
    old_storage_path = old_doc["storage_path"]
    safe_name = _sanitize_filename(filename)
    new_storage_path = f"pdfs/{doc_id}/{safe_name}"

    supabase.table("document_chunks").delete().eq("document_id", doc_id).execute()
    updated = (
        supabase.table("documents")
        .update(
            {
                "filename": filename,
                "file_size": len(file_bytes),
                "storage_path": new_storage_path,
                "processing_status": "processing",
                "chunk_count": 0,
                "error_message": None,
            }
        )
        .eq("id", doc_id)
        .execute()
    )

    if old_storage_path and old_storage_path != new_storage_path:
        try:
            supabase.storage.from_(settings.supabase_storage_bucket).remove([old_storage_path])
        except Exception:
            logger.warning("Could not remove old storage object %s", old_storage_path)

    supabase.storage.from_(settings.supabase_storage_bucket).upload(
        path=new_storage_path,
        file=file_bytes,
        file_options={"content-type": "application/pdf", "upsert": "true"},
    )
    _update_progress(doc_id, total_chunks=0, completed_chunks=0, failed_chunks=0, retry_status=None)
    return updated.data[0]


def prepare_resume_document(doc_id: str) -> tuple[dict[str, Any], bytes]:
    """Download existing PDF from Storage and prepare to resume missing chunks."""
    settings = get_settings()
    supabase = get_supabase_client()

    existing = supabase.table("documents").select("*").eq("id", doc_id).execute()
    if not existing.data:
        raise ValueError(f"Document '{doc_id}' not found.")

    doc = existing.data[0]
    storage_path = doc["storage_path"]
    file_bytes = supabase.storage.from_(settings.supabase_storage_bucket).download(storage_path)

    updated = (
        supabase.table("documents")
        .update({"processing_status": "processing", "error_message": None})
        .eq("id", doc_id)
        .execute()
    )
    _update_progress(
        doc_id,
        completed_chunks=int(doc.get("chunk_count") or 0),
        failed_chunks=0,
        retry_status=None,
    )
    return updated.data[0], file_bytes


def ingest_pdf_document(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Synchronously upload PDF and build RAG chunks/embeddings."""
    doc_record, _ = prepare_upload_document(file_bytes, filename)
    return process_document_background(doc_record["id"], file_bytes, filename)


def replace_pdf_document(doc_id: str, file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Synchronously replace an existing PDF document and rebuild its chunks and embeddings."""
    updated = prepare_replace_document(doc_id, file_bytes, filename)
    return process_document_background(updated["id"], file_bytes, filename)


def delete_pdf_document(doc_id: str) -> None:
    """Delete a document, its chunks/embeddings (via cascade), and its PDF from Supabase Storage."""
    settings = get_settings()
    supabase = get_supabase_client()

    existing = supabase.table("documents").select("id, storage_path").eq("id", doc_id).execute()
    if not existing.data:
        raise ValueError(f"Document '{doc_id}' not found.")

    storage_path = existing.data[0].get("storage_path")

    # Delete chunks explicitly as well as document row (ON DELETE CASCADE)
    supabase.table("document_chunks").delete().eq("document_id", doc_id).execute()
    supabase.table("documents").delete().eq("id", doc_id).execute()

    if storage_path:
        try:
            supabase.storage.from_(settings.supabase_storage_bucket).remove([storage_path])
        except Exception:
            logger.warning("Failed to delete storage object %s", storage_path)


FOLLOWUP_HINT_PATTERN = re.compile(
    r"\b(it|its|they|them|their|theirs|this|that|these|those|he|she|his|her|above|same|more|else|also)\b",
    re.IGNORECASE,
)


def _needs_query_rewrite(question: str) -> bool:
    """Return True only when the question is short/elliptical or contains context-dependent references."""
    words = question.strip().split()
    if len(words) <= 4:
        return True
    return bool(FOLLOWUP_HINT_PATTERN.search(question))


def _filter_clean_history(raw_history: list[dict[str, str]]) -> list[dict[str, str]]:
    """Drop failed/unavailable turns (both the user prompt and assistant fallback) to prevent contamination."""
    cleaned: list[dict[str, str]] = []
    for msg in raw_history:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        is_unavailable = (
            AITR_CONTACT_FALLBACK in content
            or "NOT_FOUND_IN_KB" in content
            or "information is currently unavailable" in content.lower()
        )
        if role == "assistant" and is_unavailable:
            if cleaned and cleaned[-1].get("role") == "user":
                cleaned.pop()
            continue
        cleaned.append(msg)
    return cleaned


def _prepare_query(question: str, history: list[dict[str, str]]) -> dict[str, Any]:
    """Classify greeting/chitchat and rewrite only genuine follow-up questions into standalone queries."""
    if GREETING_PATTERNS.match(question):
        return {"is_greeting": True, "standalone_query": question}

    if not history or not _needs_query_rewrite(question):
        return {"is_greeting": False, "standalone_query": question}

    settings = get_settings()
    client = get_gemini_client()

    recent_history = history[-6:]
    formatted_history = "\n".join(
        f"{msg.get('role', 'user').capitalize()}: {msg.get('content', '')}"
        for msg in recent_history
    )

    prompt = (
        "Given the conversation history and the user's latest message, determine:\n"
        "1. Is the latest message ONLY a greeting, farewell, or casual thank-you with no college information question?\n"
        "2. If it is a follow-up question referencing earlier context (e.g. 'it', 'that', 'their', or a short fragment), "
        "rewrite it into a clear, standalone search query. If the latest message is already self-contained or on a different topic, return it unchanged.\n\n"
        f"Conversation History:\n{formatted_history}\n\n"
        f"Latest User Message: {question}\n\n"
        'Respond strictly in JSON: {"is_greeting": boolean, "standalone_query": string}'
    )

    try:
        response = client.models.generate_content(
            model=settings.gemini_chat_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.0,
                response_mime_type="application/json",
            ),
        )
        parsed = json.loads(response.text)
        return {
            "is_greeting": bool(parsed.get("is_greeting", False)),
            "standalone_query": str(parsed.get("standalone_query") or question),
        }
    except Exception:
        return {"is_greeting": False, "standalone_query": question}


def _handle_greeting(question: str) -> str:
    """Generate a friendly conversational reply for greetings without inventing college facts."""
    settings = get_settings()
    client = get_gemini_client()
    response = client.models.generate_content(
        model=settings.gemini_chat_model,
        contents=question,
        config=types.GenerateContentConfig(
            system_instruction=(
                "You are the official AI Admission & Student Assistant for Acropolis Institute of Technology and Research (AITR), Indore. "
                "The user sent a greeting or casual conversational message. Reply warmly, concisely, and invite them to ask about "
                "Acropolis admissions, courses, departments, placements, or campus facilities. "
                "Do NOT invent or state any specific fees, dates, cutoffs, or college statistics."
            ),
            temperature=0.4,
        ),
    )
    return response.text.strip()


def answer_question(question: str, history: list[dict[str, str]] | None = None) -> dict[str, Any]:
    """Run the full RAG pipeline: query prep -> embedding -> pgvector retrieval -> grounded Gemini answer."""
    raw_history = history or []
    clean_history = _filter_clean_history(raw_history)
    prep = _prepare_query(question, clean_history)

    if prep["is_greeting"]:
        return {
            "answer": _handle_greeting(question),
            "sources": [],
            "grounded": True,
        }

    settings = get_settings()
    supabase = get_supabase_client()
    client = get_gemini_client()

    # 1. Embed the standalone query
    search_query = prep["standalone_query"]
    query_vector = generate_embeddings(
        [search_query],
        task_type="RETRIEVAL_QUERY",
    )[0]

    # 2. Vector similarity search via Supabase pgvector RPC
    rpc_result = supabase.rpc(
        "match_document_chunks",
        {
            "query_embedding": query_vector,
            "match_threshold": settings.similarity_threshold,
            "match_count": settings.top_k_chunks,
        },
    ).execute()

    chunks = rpc_result.data or []
    # If a rewritten query returned no chunks, fall back to retrieving with the raw question directly
    if not chunks and search_query.strip().lower() != question.strip().lower():
        fallback_vector = generate_embeddings(
            [question],
            task_type="RETRIEVAL_QUERY",
        )[0]
        rpc_result = supabase.rpc(
            "match_document_chunks",
            {
                "query_embedding": fallback_vector,
                "match_threshold": settings.similarity_threshold,
                "match_count": settings.top_k_chunks,
            },
        ).execute()
        chunks = rpc_result.data or []

    if not chunks:
        return {
            "answer": AITR_CONTACT_FALLBACK,
            "sources": [],
            "grounded": False,
        }

    # 3. Build grounded context block (preserve source metadata internally, omit filenames/pages in prompt)
    context_blocks = []
    seen_sources: dict[tuple[str, int], dict[str, Any]] = {}
    for idx, ch in enumerate(chunks, start=1):
        fname = ch["filename"]
        page = ch["page_number"]
        sim = round(float(ch.get("similarity", 0.0)), 3)
        context_blocks.append(f"[Reference {idx}]\n{ch['content']}")
        key = (fname, page)
        if key not in seen_sources or sim > seen_sources[key]["similarity"]:
            seen_sources[key] = {
                "filename": fname,
                "page_number": page,
                "similarity": sim,
            }

    context_text = "\n\n---\n\n".join(context_blocks)

    recent_history = clean_history[-6:]
    history_text = "\n".join(
        f"{m.get('role', 'user').capitalize()}: {m.get('content', '')}"
        for m in recent_history
    )

    system_instruction = (
        "You are a helpful AI Admission & Student Assistant.\n"
        "STRICT GROUNDING & RESPONSE RULES:\n"
        "1. Answer factual questions ONLY using the Reference Context provided below. Do NOT use outside knowledge or invent facts, fees, dates, eligibility criteria, or statistics.\n"
        "2. If the Reference Context does NOT contain enough information to answer the question, respond ONLY with:\n"
        "\"NOT_FOUND_IN_KB\"\n"
        "3. Answer directly and naturally in simple, conversational language.\n"
        "4. Use clear headings and bullet points wherever useful, and keep answers focused on what was asked without unnecessary introductions or repetitive conclusions.\n"
        "5. NEVER mention documents, PDFs, files, sources, page numbers, citations, or phrases like 'Based on the provided documents' or 'According to the uploaded PDF'."
    )

    user_prompt = (
        f"Conversation History:\n{history_text or 'None'}\n\n"
        f"Reference Context:\n{context_text}\n\n"
        f"Student Question: {question}"
    )

    response = client.models.generate_content(
        model=settings.gemini_chat_model,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.2,
        ),
    )

    raw_answer = (response.text or "").strip()
    if not raw_answer or "NOT_FOUND_IN_KB" in raw_answer:
        return {
            "answer": AITR_CONTACT_FALLBACK,
            "sources": [],
            "grounded": False,
        }

    answer_text = _clean_user_response(raw_answer)
    if not answer_text:
        return {
            "answer": AITR_CONTACT_FALLBACK,
            "sources": [],
            "grounded": False,
        }

    # Keep retrieval source metadata internally without exposing it in user-facing responses
    _ = sorted(
        seen_sources.values(),
        key=lambda s: s["similarity"],
        reverse=True,
    )

    return {
        "answer": answer_text,
        "sources": [],
        "grounded": True,
    }
