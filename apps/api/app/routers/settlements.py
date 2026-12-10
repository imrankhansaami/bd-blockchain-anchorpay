from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_merchant, require_scope
from app.errors import NotFoundError
from app.models import Merchant, Settlement
from app.schemas import (
    Paginated,
    SettlementCreateRequest,
    SettlementDetailOut,
    SettlementOut,
    SettlementProofOut,
)
from app.services import audit, ledger
from app.services import settlements as settlement_service

router = APIRouter(prefix="/settlements", tags=["settlements"])
v1 = APIRouter(prefix="/v1", tags=["api-v1"])


def _list(
    db: Session,
    merchant: Merchant,
    *,
    status: str | None,
    page: int,
    page_size: int,
) -> Paginated:
    conditions = [Settlement.merchant_id == merchant.id]
    if status:
        conditions.append(Settlement.status == status)
    total = db.scalar(select(func.count(Settlement.id)).where(*conditions)) or 0
    rows = db.scalars(
        select(Settlement)
        .where(*conditions)
        .order_by(Settlement.created_at.desc())
        .offset((max(page, 1) - 1) * min(max(page_size, 1), 100))
        .limit(min(max(page_size, 1), 100))
    ).all()
    return Paginated(
        items=[SettlementOut.model_validate(settlement) for settlement in rows],
        total=total,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@router.get("", response_model=Paginated)
def list_settlements(
    status: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list(db, merchant, status=status, page=page, page_size=page_size)


@router.post("", response_model=SettlementOut, status_code=201)
def create_settlement(
    payload: SettlementCreateRequest,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> SettlementOut:
    settlement = settlement_service.create_settlement(db, merchant, payload.speed)
    audit.log(
        db,
        action="settlement.created",
        entity_type="settlement",
        entity_id=settlement.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={
            "batch_id": settlement.batch_id,
            "net_minor": settlement.net_minor,
            "chain_mode": settlement.chain_mode,
        },
    )
    db.commit()
    return SettlementOut.model_validate(settlement)


@router.get("/{settlement_id}", response_model=SettlementDetailOut)
def get_settlement(
    settlement_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> SettlementDetailOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    if settlement.merchant_id != merchant.id:
        raise NotFoundError("Settlement not found")
    return SettlementDetailOut.model_validate(settlement)


@router.get("/{settlement_id}/proof/{payment_id}", response_model=SettlementProofOut)
def get_proof(
    settlement_id: str,
    payment_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> SettlementProofOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    if settlement.merchant_id != merchant.id:
        raise NotFoundError("Settlement not found")
    return settlement_service.proof_for_payment(db, settlement, payment_id)


# ---------- Public merchant API v1 ----------


@v1.post("/settlements", response_model=SettlementOut, status_code=201)
def api_create_settlement(
    payload: SettlementCreateRequest,
    request: Request,
    merchant: Merchant = Depends(require_scope("settlements:write")),
    db: Session = Depends(get_db),
) -> SettlementOut:
    settlement = settlement_service.create_settlement(db, merchant, payload.speed)
    audit.log(
        db,
        action="settlement.created",
        entity_type="settlement",
        entity_id=settlement.id,
        actor_id=merchant.id,
        actor_type="api_key",
        ip_address=get_client_ip(request),
        metadata={
            "batch_id": settlement.batch_id,
            "net_minor": settlement.net_minor,
            "chain_mode": settlement.chain_mode,
        },
    )
    db.commit()
    return SettlementOut.model_validate(settlement)


@v1.get("/settlements", response_model=Paginated)
def api_list_settlements(
    status: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(require_scope("settlements:read")),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list(db, merchant, status=status, page=page, page_size=page_size)


@v1.get("/settlements/{settlement_id}", response_model=SettlementDetailOut)
def api_get_settlement(
    settlement_id: str,
    merchant: Merchant = Depends(require_scope("settlements:read")),
    db: Session = Depends(get_db),
) -> SettlementDetailOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    if settlement.merchant_id != merchant.id:
        raise NotFoundError("Settlement not found")
    return SettlementDetailOut.model_validate(settlement)


@v1.get("/settlements/{settlement_id}/proof/{payment_id}", response_model=SettlementProofOut)
def api_get_proof(
    settlement_id: str,
    payment_id: str,
    merchant: Merchant = Depends(require_scope("settlements:read")),
    db: Session = Depends(get_db),
) -> SettlementProofOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    if settlement.merchant_id != merchant.id:
        raise NotFoundError("Settlement not found")
    return settlement_service.proof_for_payment(db, settlement, payment_id)


@v1.get("/balance")
def api_balance(
    merchant: Merchant = Depends(require_scope("settlements:read")),
    db: Session = Depends(get_db),
) -> dict:
    return {
        "currency": "BDT",
        "available_minor": ledger.merchant_balance(db, merchant.id),
        "merchant_id": merchant.id,
    }
