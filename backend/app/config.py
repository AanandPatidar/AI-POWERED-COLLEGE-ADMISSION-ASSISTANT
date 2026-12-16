from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    gemini_api_key: str = ""
    gemini_chat_model: str = "gemini-3.5-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "college-documents"

    cors_origins: str = "http://localhost:5173,http://localhost:5174"
    admin_allowed_emails: str = ""

    chunk_size: int = 1000
    chunk_overlap: int = 200
    top_k_chunks: int = 6
    similarity_threshold: float = 0.45

    embedding_batch_size: int = 10
    embedding_rpm_limit: int = 80
    embedding_max_retries: int = 6

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def allowed_admin_emails_set(self) -> set[str]:
        return {
            email.strip().lower()
            for email in self.admin_allowed_emails.split(",")
            if email.strip()
        }

    @property
    def is_configured(self) -> bool:
        return bool(
            self.gemini_api_key
            and self.supabase_url
            and self.supabase_service_role_key
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
