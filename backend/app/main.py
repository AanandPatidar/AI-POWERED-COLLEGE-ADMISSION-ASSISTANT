import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import admin, chat

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

settings = get_settings()

app = FastAPI(
    title="Acropolis Institute of Technology & Research - RAG API",
    description="FastAPI backend for AITR public RAG chatbot and PDF knowledge-base admin panel.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router)
app.include_router(admin.router)


@app.get("/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "configured": settings.is_configured,
        "chat_model": settings.gemini_chat_model,
        "embedding_model": settings.gemini_embedding_model,
    }
