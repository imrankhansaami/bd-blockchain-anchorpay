from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, timezone

from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ApiKey, Merchant, User
from app.security import decode_access_token, hash_api_key

bearer_scheme = HTTPBearer(auto_error=False)


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise _unauthorized()
    if credentials.credentials.startswith("sk_"):
        raise _unauthorized("API keys cannot access the dashboard")
    try:
        payload = decode_access_token(credentials.credentials)
    except Exception as exc:  # noqa: BLE001
        raise _unauthorized("Invalid or expired token") from exc

    user = db.get(User, payload.get("sub"))
    if user is None or not user.is_active:
        raise _unauthorized("User is inactive or missing")
    return user


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None:
        return None
    try:
        return get_current_user(credentials, db)
    except HTTPException:
        return None


def get_current_merchant(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Merchant:
    merchant = db.scalar(select(Merchant).where(Merchant.owner_id == user.id))
    if merchant is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No merchant profile is linked to this account",
        )
    return merchant


def get_active_merchant(merchant: Merchant = Depends(get_current_merchant)) -> Merchant:
    if merchant.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Merchant account is not active. Complete onboarding first.",
        )
    return merchant


def require_roles(*roles: str) -> Callable:
    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )
        return user

    return dependency


def _extract_api_key(request: Request, credentials: HTTPAuthorizationCredentials | None) -> str:
    header_key = request.headers.get("x-api-key")
    if header_key:
        return header_key.strip()
    if credentials and credentials.credentials.startswith("sk_"):
        return credentials.credentials.strip()
    raise _unauthorized("Missing API key. Use X-API-Key or a Bearer sk_... key.")


def get_api_key(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
    db: Session = Depends(get_db),
) -> ApiKey:
    raw_key = _extract_api_key(request, credentials)
    key_hash = hash_api_key(raw_key)
    api_key = db.scalar(select(ApiKey).where(ApiKey.key_hash == key_hash))
    if api_key is None or api_key.revoked_at is not None:
        raise _unauthorized("Invalid or revoked API key")
    api_key.last_used_at = datetime.now(timezone.utc)
    db.commit()
    return api_key


def get_api_merchant(
    api_key: ApiKey = Depends(get_api_key),
    db: Session = Depends(get_db),
) -> Merchant:
    merchant = db.get(Merchant, api_key.merchant_id)
    if merchant is None:
        raise _unauthorized("Merchant not found for this API key")
    if merchant.status != "active":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Merchant account is not active",
        )
    return merchant


def require_scope(scope: str) -> Callable:
    def dependency(
        api_key: ApiKey = Depends(get_api_key),
        db: Session = Depends(get_db),
    ) -> Merchant:
        scopes = api_key.scopes or []
        if scope not in scopes and "*" not in scopes:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"API key is missing required scope: {scope}",
            )
        merchant = db.get(Merchant, api_key.merchant_id)
        if merchant is None or merchant.status != "active":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Merchant account is not active",
            )
        return merchant

    return dependency
