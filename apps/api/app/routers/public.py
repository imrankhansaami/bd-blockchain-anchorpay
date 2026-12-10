from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Merchant, Payment, Settlement
from app.schemas import SettlementProofOut, StatusComponent, StatusOut
from app.services import chain
from app.services import settlements as settlement_service

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/status", response_model=StatusOut)
def status(db: Session = Depends(get_db)) -> StatusOut:
    health = chain.chain.health()
    chain_component = "operational" if health["healthy"] else "degraded"
    components = [
        StatusComponent(
            name="Payments API",
            status="operational",
            description="Checkout sessions, refunds and webhooks",
        ),
        StatusComponent(
            name="Hosted checkout",
            status="operational",
            description="Card, bKash, Nagad, Rocket and internet banking",
        ),
        StatusComponent(
            name="Settlement ledger",
            status="operational",
            description="Double-entry ledger and reconciliation exports",
        ),
        StatusComponent(
            name="Permissioned chain anchor",
            status=chain_component,
            description=health["message"],
        ),
        StatusComponent(
            name="Partner rails (sandbox)",
            status="operational",
            description="Acquirer and MFS adapters are running in sandbox mode",
        ),
    ]
    aggregate = "operational" if all(c.status == "operational" for c in components) else "degraded"
    return StatusOut(
        status=aggregate,
        updated_at=datetime.now(timezone.utc),
        components=components,
        incidents=[
            {
                "id": "inc_2026_11_18",
                "title": "Scheduled maintenance: settlement anchor",
                "status": "resolved",
                "started_at": "2026-11-18T02:00:00Z",
                "resolved_at": "2026-11-18T02:24:00Z",
                "summary": "Anchor worker restarted; no merchant funds were affected.",
            },
            {
                "id": "inc_2026_10_04",
                "title": "bKash sandbox latency",
                "status": "resolved",
                "started_at": "2026-10-04T15:10:00Z",
                "resolved_at": "2026-10-04T15:42:00Z",
                "summary": "Sandbox wallet responses were delayed. Production rails were not affected.",
            },
        ],
    )


@router.get("/stats")
def stats(db: Session = Depends(get_db)) -> dict:
    since = datetime.now(timezone.utc) - timedelta(days=30)
    merchants = db.scalar(select(func.count(Merchant.id)).where(Merchant.status == "active")) or 0
    volume = (
        db.scalar(
            select(func.coalesce(func.sum(Payment.amount_minor), 0)).where(
                Payment.paid_at.is_not(None),
                Payment.paid_at >= since,
                Payment.status.in_(["captured", "partially_refunded", "refunded"]),
            )
        )
        or 0
    )
    payments = (
        db.scalar(
            select(func.count(Payment.id)).where(
                Payment.paid_at.is_not(None),
                Payment.paid_at >= since,
                Payment.status.in_(["captured", "partially_refunded", "refunded"]),
            )
        )
        or 0
    )
    anchored = db.scalar(select(func.count(Settlement.id)).where(Settlement.status.in_(["anchored", "paid"]))) or 0
    return {
        "merchants_active": int(merchants),
        "volume_minor_30d": int(volume),
        "payments_30d": int(payments),
        "anchored_batches": int(anchored),
        "chain": chain.chain.health(),
        "currency": "BDT",
    }


@router.get("/proofs/{settlement_id}/{payment_id}", response_model=SettlementProofOut)
def public_proof(
    settlement_id: str,
    payment_id: str,
    db: Session = Depends(get_db),
) -> SettlementProofOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    return settlement_service.proof_for_payment(db, settlement, payment_id)


@router.get("/config")
def public_config() -> dict:
    return {
        "brand": "BD Blockchain AnchorPay",
        "tagline": "Payments you can verify.",
        "currency": "BDT",
        "checkout_methods": ["card", "mfs_bkash", "mfs_nagad", "mfs_rocket", "bank"],
        "corridors": ["USD", "AED", "SGD", "EUR"],
        "sandbox": True,
        "chain": chain.chain.health(),
        "legal_note": (
            "BD Blockchain AnchorPay is a reference implementation. Live payment services require a "
            "Bangladesh Bank licence or a licensed partner, PCI DSS scope, and bank/MFS agreements."
        ),
    }
