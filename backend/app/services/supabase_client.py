from supabase import Client, create_client
from app.config import get_settings

_supabase_client: Client | None = None


def get_supabase_client() -> Client:
    """Return a singleton Supabase client configured with the backend service role key."""
    global _supabase_client
    if _supabase_client is None:
        settings = get_settings()
        if not settings.supabase_url or not settings.supabase_service_role_key:
            raise RuntimeError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env."
            )
        _supabase_client = create_client(
            settings.supabase_url,
            settings.supabase_service_role_key,
        )
    return _supabase_client
