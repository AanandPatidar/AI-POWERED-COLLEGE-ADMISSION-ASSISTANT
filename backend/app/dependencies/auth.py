import logging

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings

logger = logging.getLogger(__name__)
bearer_scheme = HTTPBearer(auto_error=False)


def require_admin_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    """Verify Supabase access token via per-request HTTP call and enforce ADMIN_ALLOWED_EMAILS."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer token.",
        )

    settings = get_settings()
    allowed_emails = settings.allowed_admin_emails_set
    if not allowed_emails:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access is disabled: ADMIN_ALLOWED_EMAILS is not configured on the backend.",
        )

    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is not configured on the backend.",
        )

    token = credentials.credentials
    auth_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/user"

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                auth_url,
                headers={
                    "apikey": settings.supabase_service_role_key,
                    "Authorization": f"Bearer {token}",
                },
            )
    except (httpx.TimeoutException, httpx.RequestError) as exc:
        logger.warning("Supabase Auth verification network/timeout error: %s", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable. Please try again.",
        ) from exc

    if resp.status_code >= 500:
        logger.warning("Supabase Auth returned server error status=%s", resp.status_code)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service temporarily unavailable. Please try again.",
        )

    if resp.status_code in (400, 401, 403):
        logger.info("Supabase Auth rejected token with status=%s", resp.status_code)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )

    if resp.status_code != 200:
        logger.warning("Unexpected Supabase Auth status=%s", resp.status_code)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to verify authentication right now. Please try again.",
        )

    user = resp.json()
    email = (user.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unable to verify authenticated user.",
        )

    if email not in allowed_emails:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: this account is not authorized for admin access.",
        )

    return user
