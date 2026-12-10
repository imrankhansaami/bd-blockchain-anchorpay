from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_merchant
from app.enums import EscrowStatus, PaymentStatus, SettlementStatus
from app.models import AuditLog, Escrow, Merchant, Payment, Settlement
from app.schemas import (
    ChainStatus,
    DashboardOverview,
    SeriesPoint,
    SettlementOut,
)
from app.services import chain
from app.services import payments as payment_service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

PAID_STATUSES = [
    PaymentStatus.CAPTURED.value,
    PaymentStatus.PARTIALLY_REFUNDED.value,
    PaymentStatus.REFUNDED.value,
]


def _series(db: Session, merchant: Merchant, days: int) -> list[SeriesPoint]:
    today = datetime.now(timezone.utc).date()
    start = datetime.combine(today - timedelta(days=days - 1), datetime.min.time(), tzinfo=timezone.utc)
    payments = db.scalars(
        select(Payment).where(
            Payment.merchant_id == merchant.id,
            Payment.paid_at.is_not(None),
            Payment.paid_at >= start,
            Payment.status.in_(PAID_STATUSES),
        )
    ).all()
    buckets: dict[str, dict] = {}
    for offset in range(days):
        day = (today - timedelta(days=days - 1 - offset)).isoformat()
        buckets[day] = {"volume_minor": 0, "fees_minor": 0, "payments": 0}
    for payment in payments:
        key = payment.paid_at.date().isoformat() if payment.paid_at else None
        if key in buckets:
            buckets[key]["volume_minor"] += payment.amount_minor
            buckets[key]["fees_minor"] += payment.fee_minor
            buckets[key]["payments"] += 1
    return [
        SeriesPoint(
            date=day,
            volume_minor=values["volume_minor"],
            fees_minor=values["fees_minor"],
            payments=values["payments"],
        )
        for day, values in buckets.items()
    ]


@router.get("/overview", response_model=DashboardOverview)
def overview(merchant: Merchant = Depends(get_current_merchant), db: Session = Depends(get_db)) -> DashboardOverview:
    since = datetime.now(timezone.utc) - timedelta(days=30)
    paid = db.scalars(
        select(Payment).where(
            Payment.merchant_id == merchant.id,
            Payment.paid_at.is_not(None),
            Payment.paid_at >= since,
            Payment.status.in_(PAID_STATUSES),
        )
    ).all()
    volume = sum(payment.amount_minor for payment in paid)
    fees_total = sum(payment.fee_minor for payment in paid)
    captured = len(paid)
    failed = (
        db.scalar(
            select(func.count(Payment.id)).where(
                Payment.merchant_id == merchant.id,
                Payment.status == PaymentStatus.FAILED.value,
                Payment.created_at >= since,
            )
        )
        or 0
    )
    success_rate = round(captured / (captured + failed) * 100, 2) if captured + failed else 100.0

    pending_settlement = (
        db.scalar(
            select(func.coalesce(func.sum(Settlement.net_minor), 0)).where(
                Settlement.merchant_id == merchant.id,
                Settlement.status == SettlementStatus.ANCHORED.value,
            )
        )
        or 0
    )
    escrow_locked = (
        db.scalar(
            select(func.coalesce(func.sum(Escrow.amount_minor + Escrow.fee_minor), 0)).where(
                Escrow.merchant_id == merchant.id,
                Escrow.status.in_([EscrowStatus.FUNDED.value, EscrowStatus.DISPUTED.value]),
            )
        )
        or 0
    )
    anchored = (
        db.scalar(
            select(func.count(Settlement.id)).where(
                Settlement.merchant_id == merchant.id,
                Settlement.status.in_([SettlementStatus.ANCHORED.value, SettlementStatus.PAID.value]),
            )
        )
        or 0
    )

    recent_payments = db.scalars(
        select(Payment).where(Payment.merchant_id == merchant.id).order_by(Payment.created_at.desc()).limit(6)
    ).all()
    settlements = db.scalars(
        select(Settlement).where(Settlement.merchant_id == merchant.id).order_by(Settlement.created_at.desc()).limit(4)
    ).all()
    health = chain.chain.health()
    return DashboardOverview(
        volume_minor_30d=volume,
        net_revenue_minor_30d=fees_total,
        payment_count_30d=captured,
        success_rate=success_rate,
        pending_settlement_minor=int(pending_settlement),
        escrow_locked_minor=int(escrow_locked),
        anchored_batches=int(anchored),
        series=_series(db, merchant, 14),
        recent_payments=[payment_service.serialize_payment(payment) for payment in recent_payments],
        settlements=[SettlementOut.model_validate(settlement) for settlement in settlements],
        chain=ChainStatus(**health),
        merchant_status=merchant.status,
        kyc_status=merchant.kyc_status,
    )


@router.get("/series", response_model=list[SeriesPoint])
def series(
    days: int = 30,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> list[SeriesPoint]:
    return _series(db, merchant, min(max(days, 1), 90))


@router.get("/activity")
def activity(
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
    limit: int = 20,
) -> dict:
    logs = db.scalars(
        select(AuditLog)
        .where(AuditLog.actor_id == merchant.owner_id)
        .order_by(AuditLog.created_at.desc())
        .limit(min(max(limit, 1), 100))
    ).all()
    return {
        "items": [
            {
                "id": log.id,
                "action": log.action,
                "entity_type": log.entity_type,
                "entity_id": log.entity_id,
                "metadata": log.metadata_json,
                "created_at": log.created_at.isoformat(),
            }
            for log in logs
        ]
    }
