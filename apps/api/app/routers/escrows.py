from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_merchant, require_roles, require_scope
from app.errors import NotFoundError
from app.models import Escrow, Merchant
from app.schemas import (
    DisputeCreate,
    DisputeOut,
    EscrowAction,
    EscrowCreate,
    EscrowDetailOut,
    EscrowOut,
    EscrowResolve,
    Paginated,
)
from app.services import audit
from app.services import escrow as escrow_service

router = APIRouter(prefix="/escrows", tags=["escrows"])
v1 = APIRouter(prefix="/v1", tags=["api-v1"])


def _list(db: Session, merchant: Merchant, *, status: str | None, page: int, page_size: int) -> Paginated:
    conditions = [Escrow.merchant_id == merchant.id]
    if status:
        conditions.append(Escrow.status == status)
    total = db.scalar(select(func.count(Escrow.id)).where(*conditions)) or 0
    rows = db.scalars(
        select(Escrow)
        .where(*conditions)
        .order_by(Escrow.created_at.desc())
        .offset((max(page, 1) - 1) * min(max(page_size, 1), 100))
        .limit(min(max(page_size, 1), 100))
    ).all()
    return Paginated(
        items=[EscrowOut.model_validate(escrow) for escrow in rows],
        total=total,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@router.get("", response_model=Paginated)
def list_escrows(
    status: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list(db, merchant, status=status, page=page, page_size=page_size)


@router.post("", response_model=EscrowOut, status_code=201)
def create_escrow(
    payload: EscrowCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> EscrowOut:
    escrow = escrow_service.create_escrow(db, merchant, payload)
    audit.log(
        db,
        action="escrow.created",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"order_id": escrow.order_id, "amount_minor": escrow.amount_minor},
    )
    db.commit()
    return EscrowOut.model_validate(escrow)


@router.get("/{escrow_id}", response_model=EscrowDetailOut)
def get_escrow(
    escrow_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> EscrowDetailOut:
    escrow = escrow_service.get_escrow(db, escrow_id)
    if escrow.merchant_id != merchant.id:
        raise NotFoundError("Escrow not found")
    return EscrowDetailOut.model_validate(escrow)


@router.post("/{escrow_id}/release", response_model=EscrowOut)
def release_escrow(
    escrow_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> EscrowOut:
    escrow = escrow_service.get_escrow(db, escrow_id)
    if escrow.merchant_id != merchant.id:
        raise NotFoundError("Escrow not found")
    escrow = escrow_service.release_escrow(db, escrow)
    audit.log(
        db,
        action="escrow.released",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return EscrowOut.model_validate(escrow)


@router.post("/{escrow_id}/refund", response_model=EscrowOut)
def refund_escrow(
    escrow_id: str,
    payload: EscrowAction,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> EscrowOut:
    escrow = escrow_service.get_escrow(db, escrow_id)
    if escrow.merchant_id != merchant.id:
        raise NotFoundError("Escrow not found")
    escrow = escrow_service.refund_escrow(db, escrow)
    audit.log(
        db,
        action="escrow.refunded",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"note": payload.note},
    )
    db.commit()
    return EscrowOut.model_validate(escrow)


@router.post("/{escrow_id}/dispute", response_model=DisputeOut)
def dispute_escrow(
    escrow_id: str,
    payload: DisputeCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> DisputeOut:
    escrow = escrow_service.get_escrow(db, escrow_id)
    if escrow.merchant_id != merchant.id:
        raise NotFoundError("Escrow not found")
    dispute = escrow_service.dispute_escrow(db, escrow, payload.reason)
    audit.log(
        db,
        action="escrow.disputed",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"reason": payload.reason},
    )
    db.commit()
    return DisputeOut.model_validate(dispute)


@router.post("/{escrow_id}/resolve", response_model=EscrowOut)
def resolve_escrow(
    escrow_id: str,
    payload: EscrowResolve,
    request: Request,
    user=Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> EscrowOut:
    escrow = escrow_service.get_escrow(db, escrow_id)
    escrow = escrow_service.resolve_escrow(db, escrow, release_to_seller=payload.release_to_seller, notes=payload.notes)
    audit.log(
        db,
        action="escrow.resolved",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
        metadata={"release_to_seller": payload.release_to_seller},
    )
    db.commit()
    return EscrowOut.model_validate(escrow)


# ---------- Public merchant API v1 ----------


@v1.get("/escrows", response_model=Paginated)
def api_list_escrows(
    status: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(require_scope("payments:read")),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list(db, merchant, status=status, page=page, page_size=page_size)


@v1.post("/escrows", response_model=EscrowOut, status_code=201)
def api_create_escrow(
    payload: EscrowCreate,
    request: Request,
    merchant: Merchant = Depends(require_scope("payments:write")),
    db: Session = Depends(get_db),
) -> EscrowOut:
    escrow = escrow_service.create_escrow(db, merchant, payload)
    audit.log(
        db,
        action="escrow.created",
        entity_type="escrow",
        entity_id=escrow.id,
        actor_id=merchant.id,
        actor_type="api_key",
        ip_address=get_client_ip(request),
        metadata={"order_id": escrow.order_id},
    )
    db.commit()
    return EscrowOut.model_validate(escrow)
