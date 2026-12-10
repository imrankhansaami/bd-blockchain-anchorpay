from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, require_roles
from app.enums import KycStatus, MerchantStatus, PaymentStatus, SettlementStatus
from app.errors import NotFoundError
from app.models import AuditLog, Escrow, Merchant, Payment, Settlement, User
from app.schemas import (
    AdminOverview,
    AuditOut,
    EscrowOut,
    KycReviewRequest,
    MerchantAdminOut,
    MerchantStatusUpdate,
    Paginated,
    PaymentOut,
    SettlementOut,
)
from app.services import audit, chain, ledger
from app.services import payments as payment_service
from app.services import settlements as settlement_service

router = APIRouter(prefix="/admin", tags=["admin"])


def _merchant_row(db: Session, merchant: Merchant, owner_email: str | None = None) -> dict:
    volume = (
        db.scalar(
            select(func.coalesce(func.sum(Payment.amount_minor), 0)).where(
                Payment.merchant_id == merchant.id,
                Payment.status.in_(["captured", "partially_refunded", "refunded"]),
            )
        )
        or 0
    )
    fees = (
        db.scalar(
            select(func.coalesce(func.sum(Payment.fee_minor), 0)).where(
                Payment.merchant_id == merchant.id,
                Payment.status.in_(["captured", "partially_refunded", "refunded"]),
            )
        )
        or 0
    )
    return {
        "id": merchant.id,
        "legal_name": merchant.legal_name,
        "display_name": merchant.display_name,
        "slug": merchant.slug,
        "status": merchant.status,
        "kyc_status": merchant.kyc_status,
        "business_type": merchant.business_type,
        "website": merchant.website,
        "created_at": merchant.created_at,
        "approved_at": merchant.approved_at,
        "owner_email": owner_email,
        "volume_minor": int(volume),
        "fees_minor": int(fees),
    }


@router.get("/overview", response_model=AdminOverview)
def overview(user: User = Depends(require_roles("admin", "ops")), db: Session = Depends(get_db)) -> AdminOverview:
    since = datetime.now(timezone.utc) - timedelta(days=30)
    merchants_total = db.scalar(select(func.count(Merchant.id))) or 0
    merchants_pending = (
        db.scalar(select(func.count(Merchant.id)).where(Merchant.status == MerchantStatus.PENDING.value)) or 0
    )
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
    fees = (
        db.scalar(
            select(func.coalesce(func.sum(Payment.fee_minor), 0)).where(
                Payment.paid_at.is_not(None),
                Payment.paid_at >= since,
                Payment.status.in_(["captured", "partially_refunded", "refunded"]),
            )
        )
        or 0
    )
    today = datetime.now(timezone.utc).date()
    payments_today = (
        db.scalar(select(func.count(Payment.id)).where(func.date(Payment.created_at) == today.isoformat())) or 0
    )
    settlements_pending = (
        db.scalar(
            select(func.count(Settlement.id)).where(
                Settlement.status.in_([SettlementStatus.PENDING.value, SettlementStatus.ANCHORED.value])
            )
        )
        or 0
    )
    anchored = (
        db.scalar(
            select(func.count(Settlement.id)).where(
                Settlement.status.in_([SettlementStatus.ANCHORED.value, SettlementStatus.PAID.value])
            )
        )
        or 0
    )

    recent_merchants = db.scalars(select(Merchant).order_by(Merchant.created_at.desc()).limit(6)).all()
    merchant_rows = []
    for merchant in recent_merchants:
        owner = db.get(User, merchant.owner_id)
        merchant_rows.append(_merchant_row(db, merchant, owner.email if owner else None))
    recent_audit = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(8)).all()
    return AdminOverview(
        merchants_total=int(merchants_total),
        merchants_pending=int(merchants_pending),
        volume_minor_30d=int(volume),
        fees_minor_30d=int(fees),
        payments_today=int(payments_today),
        settlements_pending=int(settlements_pending),
        anchored_batches=int(anchored),
        chain=chain.chain.health(),
        recent_merchants=merchant_rows,
        recent_audit=[
            {
                "id": entry.id,
                "action": entry.action,
                "entity_type": entry.entity_type,
                "entity_id": entry.entity_id,
                "actor_type": entry.actor_type,
                "created_at": entry.created_at.isoformat(),
            }
            for entry in recent_audit
        ],
    )


@router.get("/merchants", response_model=list[MerchantAdminOut])
def list_merchants(
    status: str | None = None,
    q: str | None = None,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> list[MerchantAdminOut]:
    query = select(Merchant)
    if status:
        query = query.where(Merchant.status == status)
    if q:
        like = f"%{q}%"
        query = query.where(
            Merchant.legal_name.ilike(like) | Merchant.display_name.ilike(like) | Merchant.slug.ilike(like)
        )
    merchants = db.scalars(query.order_by(Merchant.created_at.desc())).all()
    result = []
    for merchant in merchants:
        owner = db.get(User, merchant.owner_id)
        result.append(MerchantAdminOut(**_merchant_row(db, merchant, owner.email if owner else None)))
    return result


@router.get("/merchants/{merchant_id}", response_model=MerchantAdminOut)
def get_merchant(
    merchant_id: str,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> MerchantAdminOut:
    merchant = db.get(Merchant, merchant_id)
    if merchant is None:
        raise NotFoundError("Merchant not found")
    owner = db.get(User, merchant.owner_id)
    return MerchantAdminOut(**_merchant_row(db, merchant, owner.email if owner else None))


@router.patch("/merchants/{merchant_id}/status", response_model=MerchantAdminOut)
def update_merchant_status(
    merchant_id: str,
    payload: MerchantStatusUpdate,
    request: Request,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> MerchantAdminOut:
    merchant = db.get(Merchant, merchant_id)
    if merchant is None:
        raise NotFoundError("Merchant not found")
    merchant.status = payload.status
    if payload.status == MerchantStatus.ACTIVE.value and merchant.approved_at is None:
        merchant.approved_at = datetime.now(timezone.utc)
    if payload.status == MerchantStatus.SUSPENDED.value:
        merchant.kyc_note = payload.note or merchant.kyc_note
    audit.log(
        db,
        action="admin.merchant_status",
        entity_type="merchant",
        entity_id=merchant.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
        metadata={"status": payload.status, "note": payload.note},
    )
    db.commit()
    owner = db.get(User, merchant.owner_id)
    return MerchantAdminOut(**_merchant_row(db, merchant, owner.email if owner else None))


@router.patch("/merchants/{merchant_id}/kyc", response_model=MerchantAdminOut)
def review_kyc(
    merchant_id: str,
    payload: KycReviewRequest,
    request: Request,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> MerchantAdminOut:
    merchant = db.get(Merchant, merchant_id)
    if merchant is None:
        raise NotFoundError("Merchant not found")
    merchant.kyc_status = payload.kyc_status
    merchant.kyc_note = payload.note
    if payload.kyc_status == KycStatus.APPROVED.value:
        merchant.status = MerchantStatus.ACTIVE.value
        merchant.approved_at = datetime.now(timezone.utc)
    audit.log(
        db,
        action="admin.kyc_review",
        entity_type="merchant",
        entity_id=merchant.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
        metadata={"kyc_status": payload.kyc_status, "note": payload.note},
    )
    db.commit()
    owner = db.get(User, merchant.owner_id)
    return MerchantAdminOut(**_merchant_row(db, merchant, owner.email if owner else None))


@router.get("/payments", response_model=Paginated)
def list_payments(
    status: str | None = None,
    merchant_id: str | None = None,
    page: int = 1,
    page_size: int = 25,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> Paginated:
    conditions = []
    if status:
        conditions.append(Payment.status == status)
    if merchant_id:
        conditions.append(Payment.merchant_id == merchant_id)
    total = db.scalar(select(func.count(Payment.id)).where(*conditions)) or 0
    rows = db.scalars(
        select(Payment)
        .where(*conditions)
        .order_by(Payment.created_at.desc())
        .offset((max(page, 1) - 1) * min(max(page_size, 1), 100))
        .limit(min(max(page_size, 1), 100))
    ).all()
    return Paginated(
        items=[payment_service.serialize_payment(payment) for payment in rows],
        total=total,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@router.post("/payments/{payment_id}/capture", response_model=PaymentOut)
def capture_payment(
    payment_id: str,
    request: Request,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payment = db.get(Payment, payment_id)
    if payment is None:
        raise NotFoundError("Payment not found")
    if payment.status != PaymentStatus.PENDING.value:
        raise NotFoundError("Only pending payments can be captured")
    payment_service.mark_paid(db, payment, payment.method or "card", actor=user.email)
    audit.log(
        db,
        action="admin.payment_captured",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return payment_service.serialize_payment(payment)


@router.get("/settlements", response_model=Paginated)
def list_settlements(
    status: str | None = None,
    merchant_id: str | None = None,
    page: int = 1,
    page_size: int = 25,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> Paginated:
    conditions = []
    if status:
        conditions.append(Settlement.status == status)
    if merchant_id:
        conditions.append(Settlement.merchant_id == merchant_id)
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


@router.post("/settlements/{settlement_id}/anchor", response_model=SettlementOut)
def anchor_settlement(
    settlement_id: str,
    request: Request,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> SettlementOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    settlement = settlement_service.anchor_settlement(db, settlement)
    audit.log(
        db,
        action="admin.settlement_anchor",
        entity_type="settlement",
        entity_id=settlement.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
        metadata={"chain_mode": settlement.chain_mode, "tx_hash": settlement.anchor_tx_hash},
    )
    db.commit()
    return SettlementOut.model_validate(settlement)


@router.post("/settlements/{settlement_id}/paid", response_model=SettlementOut)
def mark_settlement_paid(
    settlement_id: str,
    request: Request,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> SettlementOut:
    settlement = settlement_service.get_settlement(db, settlement_id)
    settlement = settlement_service.mark_settlement_paid(db, settlement)
    audit.log(
        db,
        action="admin.settlement_paid",
        entity_type="settlement",
        entity_id=settlement.id,
        actor_id=user.id,
        ip_address=get_client_ip(request),
        metadata={"bank_reference": settlement.bank_reference},
    )
    db.commit()
    return SettlementOut.model_validate(settlement)


@router.get("/escrows", response_model=Paginated)
def list_escrows(
    status: str | None = None,
    page: int = 1,
    page_size: int = 25,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> Paginated:
    conditions = []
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


@router.get("/audit", response_model=list[AuditOut])
def list_audit(
    action: str | None = None,
    limit: int = 100,
    user: User = Depends(require_roles("admin", "ops")),
    db: Session = Depends(get_db),
) -> list[AuditOut]:
    query = select(AuditLog)
    if action:
        query = query.where(AuditLog.action.ilike(f"%{action}%"))
    rows = db.scalars(query.order_by(AuditLog.created_at.desc()).limit(min(limit, 500))).all()
    return [AuditOut.model_validate(row) for row in rows]


@router.get("/ledger/trial-balance")
def trial_balance(user: User = Depends(require_roles("admin", "ops")), db: Session = Depends(get_db)) -> dict:
    rows = ledger.trial_balance(db)
    return {
        "items": rows,
        "debits_minor": sum(row["balance_minor"] for row in rows if row["type"] == "asset"),
        "credits_minor": sum(row["balance_minor"] for row in rows if row["type"] in ("liability", "revenue", "equity")),
    }


@router.get("/chain/health")
def chain_health(user: User = Depends(require_roles("admin", "ops"))) -> dict:
    return chain.chain.health()
