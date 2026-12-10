from __future__ import annotations

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_merchant, require_scope
from app.enums import PaymentStatus
from app.errors import ConflictError, NotFoundError
from app.models import Merchant, Payment
from app.schemas import (
    Paginated,
    PaymentCreate,
    PaymentDetailOut,
    PaymentOut,
    RefundCreate,
    RefundOut,
)
from app.services import audit, idempotency
from app.services import payments as payment_service

router = APIRouter(prefix="/payments", tags=["payments"])
v1 = APIRouter(prefix="/v1", tags=["api-v1"])


def _list_payments(
    db: Session,
    merchant: Merchant,
    *,
    status: str | None,
    method: str | None,
    q: str | None,
    page: int,
    page_size: int,
) -> Paginated:
    conditions = [Payment.merchant_id == merchant.id]
    if status:
        conditions.append(Payment.status == status)
    if method:
        conditions.append(Payment.method == method)
    if q:
        like = f"%{q}%"
        conditions.append(
            (Payment.reference.ilike(like)) | (Payment.description.ilike(like)) | (Payment.id.ilike(like))
        )
    total = db.scalar(select(func.count(Payment.id)).where(*conditions)) or 0
    rows = db.scalars(
        select(Payment)
        .where(*conditions)
        .order_by(Payment.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return Paginated(
        items=[payment_service.serialize_payment(payment) for payment in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("", response_model=Paginated)
def list_payments(
    status: str | None = None,
    method: str | None = None,
    q: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list_payments(
        db,
        merchant,
        status=status,
        method=method,
        q=q,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@router.post("", response_model=PaymentOut, status_code=201)
def create_payment(
    payload: PaymentCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payment = payment_service.create_payment(db, merchant, payload)
    audit.log(
        db,
        action="payment.created",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return payment_service.serialize_payment(payment)


@router.get("/{payment_id}", response_model=PaymentDetailOut)
def get_payment(
    payment_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PaymentDetailOut:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment not found")
    return payment_service.serialize_payment_detail(payment)


@router.post("/{payment_id}/refund", response_model=RefundOut)
def refund_payment(
    payment_id: str,
    payload: RefundCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> RefundOut:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment not found")
    refund = payment_service.refund(db, payment, payload.amount_minor, payload.reason)
    audit.log(
        db,
        action="payment.refunded",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"refund_id": refund.id, "amount_minor": refund.amount_minor},
    )
    db.commit()
    return RefundOut.model_validate(refund)


@router.post("/{payment_id}/capture", response_model=PaymentOut)
def capture_pending(
    payment_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment not found")
    if payment.status != PaymentStatus.PENDING.value:
        raise ConflictError("Only pending payments can be captured manually")
    payment_service.mark_paid(
        db, payment, payment.method or "card", actor="merchant", ip_address=get_client_ip(request)
    )
    audit.log(
        db,
        action="payment.captured",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return payment_service.serialize_payment(payment)


# ---------- Public merchant API v1 ----------


@v1.post("/payments", response_model=PaymentOut, status_code=201)
def api_create_payment(
    payload: PaymentCreate,
    request: Request,
    merchant: Merchant = Depends(require_scope("payments:write")),
    db: Session = Depends(get_db),
):
    idem_key = request.headers.get("Idempotency-Key")
    request_hash = idempotency.fingerprint(payload.model_dump(mode="json"))
    if idem_key:
        record = idempotency.lookup(db, merchant.id, idem_key)
        if record is not None:
            if record.request_hash != request_hash:
                raise ConflictError("Idempotency-Key was reused with a different request body")
            return JSONResponse(content=record.response_body, status_code=record.response_code)

    payment = payment_service.create_payment(db, merchant, payload)
    body = payment_service.serialize_payment(payment).model_dump(mode="json")
    if idem_key:
        idempotency.save(
            db,
            merchant_id=merchant.id,
            key=idem_key,
            request_hash=request_hash,
            response_code=201,
            response_body=body,
        )
    audit.log(
        db,
        action="payment.created",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.id,
        actor_type="api_key",
        ip_address=get_client_ip(request),
    )
    db.commit()
    return body


@v1.get("/payments", response_model=Paginated)
def api_list_payments(
    status: str | None = None,
    method: str | None = None,
    q: str | None = None,
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(require_scope("payments:read")),
    db: Session = Depends(get_db),
) -> Paginated:
    return _list_payments(
        db,
        merchant,
        status=status,
        method=method,
        q=q,
        page=max(page, 1),
        page_size=min(max(page_size, 1), 100),
    )


@v1.get("/payments/{payment_id}", response_model=PaymentDetailOut)
def api_get_payment(
    payment_id: str,
    merchant: Merchant = Depends(require_scope("payments:read")),
    db: Session = Depends(get_db),
) -> PaymentDetailOut:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment not found")
    return payment_service.serialize_payment_detail(payment)


@v1.post("/payments/{payment_id}/refund", response_model=RefundOut)
def api_refund_payment(
    payment_id: str,
    payload: RefundCreate,
    merchant: Merchant = Depends(require_scope("payments:write")),
    db: Session = Depends(get_db),
) -> RefundOut:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment not found")
    refund = payment_service.refund(db, payment, payload.amount_minor, payload.reason)
    return RefundOut.model_validate(refund)
