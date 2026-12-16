from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.config import get_settings
from app.dependencies.auth import require_admin_user
from app.services.rag_service import (
    delete_pdf_document,
    ingest_pdf_document,
    replace_pdf_document,
)
from app.services.supabase_client import get_supabase_client

router = APIRouter(
    prefix="/api/admin",
    tags=["Admin PDF Management"],
    dependencies=[Depends(require_admin_user)],
)

MAX_PDF_BYTES = 25 * 1024 * 1024  # 25 MB limit suitable for free-tier storage & memory


def _validate_pdf_upload(file: UploadFile, content: bytes) -> None:
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail=f"File '{file.filename}' is not a PDF. Only .pdf files are supported.",
        )
    if not content:
        raise HTTPException(
            status_code=400,
            detail=f"File '{file.filename}' is empty.",
        )
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File '{file.filename}' exceeds the 25 MB limit.",
        )


def _require_configured() -> None:
    settings = get_settings()
    if not settings.is_configured:
        raise HTTPException(
            status_code=503,
            detail="Backend is missing GEMINI_API_KEY or Supabase configuration in backend/.env.",
        )


@router.get("/stats")
def get_admin_stats() -> dict:
    _require_configured()
    supabase = get_supabase_client()
    res = (
        supabase.table("documents")
        .select("*")
        .order("upload_timestamp", desc=True)
        .execute()
    )
    docs = res.data or []
    total = len(docs)
    processed = sum(1 for d in docs if d.get("processing_status") == "processed")
    failed = sum(1 for d in docs if d.get("processing_status") == "failed")
    processing = sum(1 for d in docs if d.get("processing_status") in ("pending", "processing"))
    total_chunks = sum(int(d.get("chunk_count") or 0) for d in docs)

    return {
        "total_documents": total,
        "processed_documents": processed,
        "failed_documents": failed,
        "processing_documents": processing,
        "total_chunks": total_chunks,
        "recent_documents": docs[:5],
    }


@router.get("/documents")
def list_documents() -> dict:
    _require_configured()
    supabase = get_supabase_client()
    res = (
        supabase.table("documents")
        .select("*")
        .order("upload_timestamp", desc=True)
        .execute()
    )
    return {"documents": res.data or []}


@router.post("/documents/upload")
async def upload_documents(files: list[UploadFile] = File(...)) -> dict:
    _require_configured()
    if not files:
        raise HTTPException(status_code=400, detail="Please select at least one PDF file.")

    results = []
    for file in files:
        content = await file.read()
        _validate_pdf_upload(file, content)
        record = ingest_pdf_document(content, file.filename or "document.pdf")
        results.append(record)

    return {"documents": results}


@router.put("/documents/{doc_id}/replace")
async def replace_document(doc_id: str, file: UploadFile = File(...)) -> dict:
    _require_configured()
    content = await file.read()
    _validate_pdf_upload(file, content)

    try:
        updated = replace_pdf_document(doc_id, content, file.filename or "document.pdf")
        return {"document": updated}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/documents/{doc_id}")
def delete_document(doc_id: str) -> dict:
    _require_configured()
    try:
        delete_pdf_document(doc_id)
        return {"deleted": True, "id": doc_id}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
