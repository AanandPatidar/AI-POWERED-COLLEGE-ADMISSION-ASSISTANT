from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

from app.config import get_settings
from app.services.rag_service import answer_question

router = APIRouter(prefix="/api/chat", tags=["Chatbot"])


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list)


class SourceReference(BaseModel):
    filename: str
    page_number: int
    similarity: float


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceReference]
    grounded: bool


@router.post("", response_model=ChatResponse)
def chat_endpoint(payload: ChatRequest) -> ChatResponse:
    settings = get_settings()
    if not settings.is_configured:
        raise HTTPException(
            status_code=503,
            detail="Backend is missing GEMINI_API_KEY or Supabase configuration in backend/.env.",
        )

    try:
        history_dicts = [m.model_dump() for m in payload.history]
        result = answer_question(payload.question.strip(), history_dicts)
        return ChatResponse(**result)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {exc}") from exc
