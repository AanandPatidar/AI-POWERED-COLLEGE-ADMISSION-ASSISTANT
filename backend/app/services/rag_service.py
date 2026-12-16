import json
import logging
import re
import uuid
from typing import Any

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
    "I could not find this specific information in the currently uploaded Acropolis documents. "
    "For accurate and up-to-date details, please contact the Acropolis Institute of Technology and Research "
    "Admissions / Administration Office:\n\n"
    "- **Admissions Email:** admission@acropolis.in\n"
    "- **General Inquiries:** info@acropolis.in\n"
    "- **Phone:** 0731-4730000, 0731-4730001\n"
    "- **Campus:** Bypass Road, Manglia Square, Manglaya Sadak, Indore (M.P.) - 453771"
)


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


def generate_embeddings(
    texts: list[str],
    task_type: str = "RETRIEVAL_DOCUMENT",
) -> list[list[float]]:
    """Generate normalized embeddings using Gemini embedding model in batches."""
    if not texts:
        return []

    settings = get_settings()
    client = get_gemini_client()
    all_embeddings: list[list[float]] = []
    batch_size = 20

    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        response = client.models.embed_content(
            model=settings.gemini_embedding_model,
            contents=batch,
            config=types.EmbedContentConfig(
                task_type=task_type,
                output_dimensionality=settings.embedding_dimensions,
            ),
        )
        for emb in response.embeddings:
            all_embeddings.append(list(emb.values))

    return all_embeddings


def _store_chunks_and_embeddings(
    supabase: Any,
    doc_id: str,
    file_bytes: bytes,
    filename: str,
) -> int:
    """Extract PDF chunks, embed them, and insert into Supabase document_chunks."""
    settings = get_settings()
    chunks = extract_and_chunk_pdf(
        pdf_bytes=file_bytes,
        filename=filename,
        chunk_size=settings.chunk_size,
        chunk_overlap=settings.chunk_overlap,
    )

    texts = [chunk.content for chunk in chunks]
    embeddings = generate_embeddings(texts, task_type="RETRIEVAL_DOCUMENT")

    rows = []
    for chunk, vector in zip(chunks, embeddings):
        rows.append(
            {
                "document_id": doc_id,
                "chunk_index": chunk.chunk_index,
                "content": chunk.content,
                "page_number": chunk.page_number,
                "metadata": chunk.metadata,
                "embedding": vector,
            }
        )

    # Insert in batches to stay well within payload limits
    insert_batch_size = 50
    for i in range(0, len(rows), insert_batch_size):
        supabase.table("document_chunks").insert(rows[i : i + insert_batch_size]).execute()

    return len(rows)


def ingest_pdf_document(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Upload PDF to Supabase Storage, create metadata record, and build RAG chunks/embeddings."""
    settings = get_settings()
    supabase = get_supabase_client()

    safe_name = _sanitize_filename(filename)
    doc_id = str(uuid.uuid4())
    storage_path = f"pdfs/{doc_id}/{safe_name}"

    # 1. Create initial metadata row in 'processing' state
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
        # 2. Upload original PDF to Supabase Storage
        supabase.storage.from_(settings.supabase_storage_bucket).upload(
            path=storage_path,
            file=file_bytes,
            file_options={"content-type": "application/pdf", "upsert": "true"},
        )

        # 3. Extract, chunk, embed, and store vectors
        chunk_count = _store_chunks_and_embeddings(supabase, doc_id, file_bytes, filename)

        # 4. Mark as processed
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
        return updated.data[0]
    except Exception as exc:
        logger.exception("Failed to process PDF %s (%s)", filename, doc_id)
        # Clean up any partial chunks so stale/partial vectors never remain
        try:
            supabase.table("document_chunks").delete().eq("document_id", doc_id).execute()
        except Exception:
            pass
        failed = (
            supabase.table("documents")
            .update(
                {
                    "processing_status": "failed",
                    "chunk_count": 0,
                    "error_message": str(exc)[:1000],
                }
            )
            .eq("id", doc_id)
            .execute()
        )
        return failed.data[0] if failed.data else {**doc_record, "processing_status": "failed", "error_message": str(exc)}


def replace_pdf_document(doc_id: str, file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Replace an existing PDF document and rebuild its chunks and embeddings cleanly."""
    settings = get_settings()
    supabase = get_supabase_client()

    existing = supabase.table("documents").select("*").eq("id", doc_id).execute()
    if not existing.data:
        raise ValueError(f"Document '{doc_id}' not found.")

    old_doc = existing.data[0]
    old_storage_path = old_doc["storage_path"]
    safe_name = _sanitize_filename(filename)
    new_storage_path = f"pdfs/{doc_id}/{safe_name}"

    # 1. Mark as processing and remove old chunks immediately so outdated info isn't retrieved
    supabase.table("document_chunks").delete().eq("document_id", doc_id).execute()
    supabase.table("documents").update(
        {
            "filename": filename,
            "file_size": len(file_bytes),
            "storage_path": new_storage_path,
            "processing_status": "processing",
            "chunk_count": 0,
            "error_message": None,
        }
    ).eq("id", doc_id).execute()

    try:
        # 2. Remove old file from storage if path changed
        if old_storage_path and old_storage_path != new_storage_path:
            try:
                supabase.storage.from_(settings.supabase_storage_bucket).remove([old_storage_path])
            except Exception:
                logger.warning("Could not remove old storage object %s", old_storage_path)

        # 3. Upload new PDF
        supabase.storage.from_(settings.supabase_storage_bucket).upload(
            path=new_storage_path,
            file=file_bytes,
            file_options={"content-type": "application/pdf", "upsert": "true"},
        )

        # 4. Extract, chunk, embed, and store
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
        return updated.data[0]
    except Exception as exc:
        logger.exception("Failed to replace PDF %s (%s)", filename, doc_id)
        try:
            supabase.table("document_chunks").delete().eq("document_id", doc_id).execute()
        except Exception:
            pass
        failed = (
            supabase.table("documents")
            .update(
                {
                    "processing_status": "failed",
                    "chunk_count": 0,
                    "error_message": str(exc)[:1000],
                }
            )
            .eq("id", doc_id)
            .execute()
        )
        return failed.data[0]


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


def _prepare_query(question: str, history: list[dict[str, str]]) -> dict[str, Any]:
    """Classify greeting/chitchat and rewrite follow-up questions into standalone search queries."""
    if GREETING_PATTERNS.match(question):
        return {"is_greeting": True, "standalone_query": question}

    if not history:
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
        "2. If it is a question (especially a follow-up with pronouns like 'it', 'that', 'their'), rewrite it into a clear, standalone search query for the uploaded knowledge-base documents.\n\n"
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
    # Exclude prior fallback / not-found replies so they do not bias subsequent answers
    clean_history = [
        m
        for m in raw_history
        if AITR_CONTACT_FALLBACK not in m.get("content", "")
        and "NOT_FOUND_IN_KB" not in m.get("content", "")
    ]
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
    query_vector = generate_embeddings(
        [prep["standalone_query"]],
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
    if not chunks:
        return {
            "answer": AITR_CONTACT_FALLBACK,
            "sources": [],
            "grounded": False,
        }

    # 3. Build grounded context block with explicit source & page metadata
    context_blocks = []
    seen_sources: dict[tuple[str, int], dict[str, Any]] = {}
    for idx, ch in enumerate(chunks, start=1):
        fname = ch["filename"]
        page = ch["page_number"]
        sim = round(float(ch.get("similarity", 0.0)), 3)
        context_blocks.append(
            f"[Excerpt {idx} | Source: {fname} | Page: {page} | Relevance: {sim}]\n{ch['content']}"
        )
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
        "You are the official AI Assistant for Acropolis Institute of Technology and Research (AITR), Indore.\n"
        "STRICT GROUNDING RULES:\n"
        "1. Answer factual questions ONLY using the provided Document Excerpts below, regardless of which institute or document name appears in the uploaded files.\n"
        "2. Do NOT use outside knowledge or guess/invent fees, dates, eligibility criteria, faculty names, or statistics.\n"
        "3. Cite the source document name and page number (e.g., `(Source: Brochure.pdf, Page 4)`) for the facts you state.\n"
        "4. If the Document Excerpts do NOT contain enough information to answer the question, respond ONLY with:\n"
        "\"NOT_FOUND_IN_KB\"\n"
        "5. Keep the response clear, structured (bullet points where helpful), and student-friendly."
    )

    user_prompt = (
        f"Conversation History:\n{history_text or 'None'}\n\n"
        f"Retrieved Document Excerpts:\n{context_text}\n\n"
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

    answer_text = (response.text or "").strip()
    if not answer_text or "NOT_FOUND_IN_KB" in answer_text:
        return {
            "answer": AITR_CONTACT_FALLBACK,
            "sources": [],
            "grounded": False,
        }

    sources_list = sorted(
        seen_sources.values(),
        key=lambda s: s["similarity"],
        reverse=True,
    )

    return {
        "answer": answer_text,
        "sources": sources_list,
        "grounded": True,
    }
