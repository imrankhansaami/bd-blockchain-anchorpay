from __future__ import annotations

import secrets
from datetime import datetime, timezone
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_client_ip, get_current_merchant
from app.enums import PaymentStatus
from app.errors import AppError, ConflictError, NotFoundError
from app.models import Merchant, Payment
from app.schemas import (
    CheckoutOut,
    CheckoutPayRequest,
    CheckoutPayResponse,
    Paginated,
    PaymentCreate,
    PaymentOut,
)
from app.services import audit
from app.services import payments as payment_service

checkout = APIRouter(prefix="/checkout", tags=["checkout"])
links = APIRouter(prefix="/payment-links", tags=["payment-links"])


def _redirect_url(base: str | None, payment: Payment, status: str) -> str:
    fallback = f"{settings.public_web_url}/checkout/{payment.checkout_token}?status={status}"
    if not base:
        return fallback
    separator = "&" if "?" in base else "?"
    return f"{base}{separator}{urlencode({'status': status, 'payment_id': payment.id, 'reference': payment.reference})}"


@checkout.get("/{token}", response_model=CheckoutOut)
def get_checkout(token: str, db: Session = Depends(get_db)) -> CheckoutOut:
    payment = db.scalar(select(Payment).where(Payment.checkout_token == token))
    if payment is None:
        raise NotFoundError("Checkout session not found")
    if payment.status == PaymentStatus.CREATED.value and payment.expires_at < datetime.now(timezone.utc):
        payment.status = PaymentStatus.EXPIRED.value
        db.commit()
    merchant = db.get(Merchant, payment.merchant_id)
    store = payment.store
    return CheckoutOut(
        payment_id=payment.id,
        reference=payment.reference,
        description=payment.description,
        amount_minor=payment.amount_minor,
        currency=payment.currency,
        status=payment.status,
        merchant_name=merchant.display_name if merchant else "BD Blockchain AnchorPay merchant",
        store_name=store.name if store else "Online store",
        brand_color=store.brand_color if store else "#0f766e",
        support_email=store.support_email if store else None,
        support_phone=store.support_phone if store else None,
        methods=payment_service.checkout_methods(),
        expires_at=payment.expires_at,
        customer_name=payment.customer.name if payment.customer else None,
    )


@checkout.post("/{token}/pay", response_model=CheckoutPayResponse)
def pay_checkout(
    token: str,
    payload: CheckoutPayRequest,
    db: Session = Depends(get_db),
) -> CheckoutPayResponse:
    payment = db.scalar(select(Payment).where(Payment.checkout_token == token))
    if payment is None:
        raise NotFoundError("Checkout session not found")
    if payment.status == PaymentStatus.CAPTURED.value:
        return CheckoutPayResponse(
            status="captured",
            payment_id=payment.id,
            message="Payment already completed",
            redirect_url=_redirect_url(payment.success_url, payment, "success"),
            receipt_id=payment.id,
        )
    if payment.status == PaymentStatus.CANCELLED.value:
        raise ConflictError("This checkout is no longer payable")
    if payment.status == PaymentStatus.EXPIRED.value:
        raise AppError(410, "Checkout session expired", "expired")
    if payment.status == PaymentStatus.FAILED.value:
        # Sandbox convenience: a declined attempt can be retried on the same
        # checkout. Production intents should create a fresh payment instead.
        payment.status = PaymentStatus.CREATED.value
        db.commit()

    outcome, message = payment_service.sandbox_outcome(payload.method, payload.model_dump())
    if outcome == "success":
        payment_service.mark_paid(db, payment, payload.method, actor="checkout")
        return CheckoutPayResponse(
            status="captured",
            payment_id=payment.id,
            message=message,
            redirect_url=_redirect_url(payment.success_url, payment, "success"),
            receipt_id=payment.id,
        )
    if outcome == "pending":
        payment_service.mark_pending(db, payment, payload.method, message)
        return CheckoutPayResponse(
            status="pending",
            payment_id=payment.id,
            message=message,
            redirect_url=_redirect_url(payment.success_url, payment, "pending"),
        )

    payment_service.fail_payment(db, payment, payload.method, message)
    return CheckoutPayResponse(
        status="failed",
        payment_id=payment.id,
        message=message,
        redirect_url=_redirect_url(payment.cancel_url, payment, "failed"),
    )


@checkout.get("/{token}/status")
def checkout_status(token: str, db: Session = Depends(get_db)) -> dict:
    payment = db.scalar(select(Payment).where(Payment.checkout_token == token))
    if payment is None:
        raise NotFoundError("Checkout session not found")
    return {
        "payment_id": payment.id,
        "reference": payment.reference,
        "status": payment.status,
        "amount_minor": payment.amount_minor,
        "currency": payment.currency,
    }


@links.get("", response_model=Paginated)
def list_links(
    page: int = 1,
    page_size: int = 20,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> Paginated:
    conditions = [
        Payment.merchant_id == merchant.id,
        Payment.reference.ilike("LINK-%"),
    ]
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


@links.post("", response_model=PaymentOut, status_code=201)
def create_link(
    payload: PaymentCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> PaymentOut:
    payload.reference = f"LINK-{secrets.token_hex(4).upper()}"
    payment = payment_service.create_payment(db, merchant, payload)
    audit.log(
        db,
        action="payment_link.created",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"amount_minor": payment.amount_minor},
    )
    db.commit()
    return payment_service.serialize_payment(payment)


@links.delete("/{payment_id}")
def cancel_link(
    payment_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> dict:
    payment = db.get(Payment, payment_id)
    if payment is None or payment.merchant_id != merchant.id:
        raise NotFoundError("Payment link not found")
    if payment.status not in (PaymentStatus.CREATED.value, PaymentStatus.PENDING.value):
        raise ConflictError("Only unpaid links can be cancelled")
    payment.status = PaymentStatus.CANCELLED.value
    audit.log(
        db,
        action="payment_link.cancelled",
        entity_type="payment",
        entity_id=payment.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Payment link cancelled"}
