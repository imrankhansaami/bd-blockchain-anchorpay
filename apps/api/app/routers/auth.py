from __future__ import annotations

import re
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_client_ip, get_current_user
from app.enums import KycStatus, MerchantStatus, UserRole
from app.errors import AppError, ConflictError, NotFoundError
from app.models import Merchant, Store, User
from app.schemas import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    MerchantOut,
    MeResponse,
    RegisterRequest,
    UserOut,
)
from app.security import create_access_token, hash_password, verify_password
from app.services import audit

router = APIRouter(prefix="/auth", tags=["auth"])


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return base[:50] or f"merchant-{secrets.token_hex(3)}"


def _unique_slug(db: Session, value: str) -> str:
    base = _slugify(value)
    slug = base
    while db.scalar(select(Merchant.id).where(Merchant.slug == slug)) is not None:
        slug = f"{base}-{secrets.token_hex(2)}"
    return slug


def _merchant_out(merchant: Merchant | None) -> MerchantOut | None:
    return MerchantOut.model_validate(merchant) if merchant else None


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(payload: RegisterRequest, request: Request, db: Session = Depends(get_db)) -> AuthResponse:
    email = str(payload.email).lower()
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        raise ConflictError("An account with this email already exists")

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        role=UserRole.MERCHANT.value,
    )
    db.add(user)
    db.flush()

    merchant = Merchant(
        owner_id=user.id,
        legal_name=payload.business_name,
        display_name=payload.business_name,
        slug=_unique_slug(db, payload.business_name),
        business_type=payload.business_type,
        website=payload.website,
        status=MerchantStatus.ACTIVE.value if settings.auto_approve_merchants else MerchantStatus.PENDING.value,
        kyc_status=KycStatus.APPROVED.value if settings.auto_approve_merchants else KycStatus.NOT_STARTED.value,
        approved_at=datetime.now(timezone.utc) if settings.auto_approve_merchants else None,
    )
    db.add(merchant)
    db.flush()

    db.add(
        Store(
            merchant_id=merchant.id,
            name=f"{payload.business_name} Store",
            domain=payload.website,
            brand_color="#0f766e",
        )
    )
    audit.log(
        db,
        action="auth.register",
        entity_type="merchant",
        entity_id=merchant.id,
        actor_id=user.id,
        actor_type="user",
        ip_address=get_client_ip(request),
        metadata={"email": email, "auto_approved": settings.auto_approve_merchants},
    )
    db.commit()
    db.refresh(user)
    db.refresh(merchant)

    token = create_access_token(subject=user.id, role=user.role, merchant_id=merchant.id)
    return AuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        merchant=_merchant_out(merchant),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)) -> AuthResponse:
    email = str(payload.email).lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise AppError(401, "Invalid email or password", "invalid_credentials")
    if not user.is_active:
        raise AppError(403, "This account has been deactivated", "inactive_user")
    user.last_login_at = datetime.now(timezone.utc)
    merchant = db.scalar(select(Merchant).where(Merchant.owner_id == user.id))
    audit.log(
        db,
        action="auth.login",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        actor_type="user",
        ip_address=get_client_ip(request),
        metadata={"email": email},
    )
    db.commit()
    db.refresh(user)
    if merchant:
        db.refresh(merchant)
    token = create_access_token(subject=user.id, role=user.role, merchant_id=merchant.id if merchant else None)
    return AuthResponse(
        access_token=token,
        user=UserOut.model_validate(user),
        merchant=_merchant_out(merchant),
    )


@router.get("/me", response_model=MeResponse)
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> MeResponse:
    merchant = db.scalar(select(Merchant).where(Merchant.owner_id == user.id))
    return MeResponse(user=UserOut.model_validate(user), merchant=_merchant_out(merchant))


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if not verify_password(payload.current_password, user.password_hash):
        raise AppError(401, "Current password is incorrect", "invalid_password")
    user.password_hash = hash_password(payload.new_password)
    audit.log(
        db,
        action="auth.change_password",
        entity_type="user",
        entity_id=user.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Password updated"}


@router.get("/demo-credentials")
def demo_credentials() -> dict:
    """Only exposed in development to make the seeded demo easy to open."""
    if settings.is_production:
        raise NotFoundError()
    return {
        "admin": {"email": settings.demo_admin_email, "password": settings.demo_admin_password},
        "merchant": {
            "email": settings.demo_merchant_email,
            "password": settings.demo_merchant_password,
        },
    }
