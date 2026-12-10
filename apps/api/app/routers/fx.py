from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_merchant, require_scope
from app.errors import NotFoundError
from app.models import Merchant, Payout
from app.schemas import (
    FxQuoteOut,
    FxQuoteRequest,
    Paginated,
    PayoutCreate,
    PayoutOut,
)
from app.services import audit, fx

router = APIRouter(prefix="/fx", tags=["fx"])
payouts = APIRouter(prefix="/payouts", tags=["payouts"])
v1 = APIRouter(prefix="/v1", tags=["api-v1"])


@router.get("/corridors")
def corridors() -> dict:
    return {
        "base_currency": "BDT",
        "corridors": [
            {
                "currency": code,
                "name": details["name"],
                "corridor": details["corridor"],
                "indicative_rate": details["rate"],
                "fee_bps": details["fee_bps"],
                "settlement": "T+1 to T+2 after compliance approval",
            }
            for code, details in fx.CORRIDORS.items()
        ],
        "note": "Indicative sandbox rates. Live FX requires an AD bank / licensed partner.",
    }


@router.post("/quotes", response_model=FxQuoteOut)
def create_quote(
    payload: FxQuoteRequest,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> FxQuoteOut:
    record = fx.quote(db, merchant, payload.to_currency, payload.amount_minor)
    return FxQuoteOut.model_validate(record)


@payouts.get("", response_model=Paginated)
def list_payouts(
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> Paginated:
    conditions = [Payout.merchant_id == merchant.id]
    total = db.scalar(select(func.count(Payout.id)).where(*conditions)) or 0
    rows = db.scalars(
        select(Payout)
        .where(*conditions)
        .order_by(Payout.created_at.desc())
        .offset((max(page, 1) - 1) * min(max(page_size, 1), 100))
        .limit(min(max(page_size, 1), 100))
    ).all()
    return Paginated(
        items=[PayoutOut.model_validate(payout) for payout in rows],
        total=total,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@payouts.post("", response_model=PayoutOut, status_code=201)
def create_payout(
    payload: PayoutCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PayoutOut:
    payout = fx.create_payout(
        db,
        merchant,
        amount_minor=payload.amount_minor,
        destination_type=payload.destination_type,
        destination_name=payload.destination_name,
        destination_account=payload.destination_account,
        to_currency=payload.to_currency,
        purpose=payload.purpose,
    )
    audit.log(
        db,
        action="payout.created",
        entity_type="payout",
        entity_id=payout.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={
            "amount_minor": payout.amount_minor,
            "corridor": payout.corridor,
            "fee_minor": payout.fee_minor,
        },
    )
    db.commit()
    return PayoutOut.model_validate(payout)


@payouts.get("/{payout_id}", response_model=PayoutOut)
def get_payout(
    payout_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PayoutOut:
    payout = db.get(Payout, payout_id)
    if payout is None or payout.merchant_id != merchant.id:
        raise NotFoundError("Payout not found")
    return PayoutOut.model_validate(payout)


@v1.get("/fx/corridors")
def api_corridors(merchant: Merchant = Depends(require_scope("settlements:read"))) -> dict:
    return corridors()


@v1.post("/fx/quotes", response_model=FxQuoteOut)
def api_quote(
    payload: FxQuoteRequest,
    merchant: Merchant = Depends(require_scope("settlements:read")),
    db: Session = Depends(get_db),
) -> FxQuoteOut:
    record = fx.quote(db, merchant, payload.to_currency, payload.amount_minor)
    return FxQuoteOut.model_validate(record)
