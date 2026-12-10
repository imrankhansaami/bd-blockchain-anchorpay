from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.enums import (
    METHOD_CHANNELS,
    METHOD_LABELS,
    TEST_CARDS,
    TEST_MFS,
    PaymentChannel,
    PaymentMethod,
    PaymentStatus,
)
from app.errors import AppError, ConflictError, NotFoundError, ValidationError
from app.models import Customer, Merchant, Payment, PaymentEvent, Refund, Store
from app.schemas import PaymentCreate, PaymentDetailOut, PaymentOut
from app.services import fees, ledger, webhooks

DISPOSABLE_DOMAINS = {
    "mailinator.com",
    "tempmail.com",
    "10minutemail.com",
    "guerrillamail.com",
    "yopmail.com",
}


def assess_risk(db: Session, merchant: Merchant, payload: PaymentCreate) -> tuple[int, list[str]]:
    score = 0
    flags: list[str] = []
    if payload.customer_email and payload.customer_email.split("@")[-1].lower() in DISPOSABLE_DOMAINS:
        score += 35
        flags.append("disposable_email")
    if payload.amount_minor >= 10_000_000:
        score += 25
        flags.append("high_value")
    elif payload.amount_minor >= 5_000_000:
        score += 10
        flags.append("elevated_value")
    since = datetime.now(timezone.utc) - timedelta(hours=1)
    velocity = db.scalar(
        select(func.count(Payment.id)).where(
            Payment.merchant_id == merchant.id,
            Payment.created_at >= since,
        )
    )
    if (velocity or 0) >= 30:
        score += 20
        flags.append("velocity")
    if (
        payload.customer_phone
        and not payload.customer_phone.startswith("+880")
        and not payload.customer_phone.startswith("01")
    ):
        score += 10
        flags.append("non_bd_phone")
    return min(score, 100), flags


def _find_or_create_customer(db: Session, merchant: Merchant, payload: PaymentCreate) -> Customer | None:
    if not payload.customer_email and not payload.customer_phone:
        return None
    query = select(Customer).where(Customer.merchant_id == merchant.id)
    if payload.customer_email:
        query = query.where(Customer.email == str(payload.customer_email))
    else:
        query = query.where(Customer.phone == payload.customer_phone)
    customer = db.scalar(query)
    if customer is None:
        customer = Customer(
            merchant_id=merchant.id,
            name=payload.customer_name or "Guest customer",
            email=str(payload.customer_email) if payload.customer_email else None,
            phone=payload.customer_phone,
        )
        db.add(customer)
        db.flush()
    else:
        if payload.customer_name:
            customer.name = payload.customer_name
        if payload.customer_phone:
            customer.phone = payload.customer_phone
    return customer


def create_payment(db: Session, merchant: Merchant, payload: PaymentCreate) -> Payment:
    existing = db.scalar(
        select(Payment).where(Payment.merchant_id == merchant.id, Payment.reference == payload.reference)
    )
    if existing is not None:
        raise ConflictError(f"A payment with reference '{payload.reference}' already exists")

    store: Store | None = None
    if payload.store_id:
        store = db.get(Store, payload.store_id)
        if store is None or store.merchant_id != merchant.id:
            raise NotFoundError("Store not found")
    else:
        store = db.scalar(select(Store).where(Store.merchant_id == merchant.id).limit(1))
    if store is None:
        raise ValidationError("Create a store before accepting payments")

    customer = _find_or_create_customer(db, merchant, payload)
    risk_score, risk_flags = assess_risk(db, merchant, payload)
    quote = fees.quote(merchant, payload.amount_minor, PaymentMethod.CARD.value)

    token = secrets.token_urlsafe(24)
    payment = Payment(
        merchant_id=merchant.id,
        store_id=store.id,
        customer_id=customer.id if customer else None,
        reference=payload.reference,
        description=payload.description,
        amount_minor=payload.amount_minor,
        fee_minor=quote["fee_minor"],
        net_minor=quote["net_minor"],
        currency=payload.currency,
        status=PaymentStatus.CREATED.value,
        risk_score=risk_score,
        risk_flags=risk_flags,
        checkout_token=token,
        success_url=payload.success_url,
        cancel_url=payload.cancel_url,
        metadata_json=payload.metadata,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
    )
    db.add(payment)
    db.flush()
    db.add(
        PaymentEvent(
            payment_id=payment.id,
            type="payment.created",
            payload={
                "reference": payment.reference,
                "amount_minor": payment.amount_minor,
                "currency": payment.currency,
                "risk_score": risk_score,
            },
        )
    )
    db.commit()
    db.refresh(payment)

    webhooks.enqueue(
        db,
        merchant.id,
        "payment.created",
        {
            "event": "payment.created",
            "data": {
                "id": payment.id,
                "reference": payment.reference,
                "amount_minor": payment.amount_minor,
                "currency": payment.currency,
                "status": payment.status,
                "checkout_url": f"{settings.public_web_url}/checkout/{payment.checkout_token}",
            },
        },
    )
    db.commit()
    return payment


def checkout_methods() -> list[dict[str, str]]:
    return [
        {
            "id": PaymentMethod.CARD.value,
            "label": "Visa / Mastercard",
            "channel": PaymentChannel.CARD.value,
            "description": "Local and international cards",
        },
        {
            "id": PaymentMethod.MFS_BKASH.value,
            "label": "bKash",
            "channel": PaymentChannel.MFS.value,
            "description": "Pay from your bKash wallet",
        },
        {
            "id": PaymentMethod.MFS_NAGAD.value,
            "label": "Nagad",
            "channel": PaymentChannel.MFS.value,
            "description": "Pay from your Nagad wallet",
        },
        {
            "id": PaymentMethod.MFS_ROCKET.value,
            "label": "Rocket",
            "channel": PaymentChannel.MFS.value,
            "description": "Pay from your Rocket wallet",
        },
        {
            "id": PaymentMethod.BANK.value,
            "label": "Internet banking",
            "channel": PaymentChannel.BANK.value,
            "description": "City Bank, IBBL, Southeast, Meghna",
        },
    ]


def sandbox_outcome(method: str, data: dict) -> tuple[str, str]:
    """Return (status, message) for the sandbox acquirer simulator."""
    if method in (PaymentMethod.CARD.value, PaymentMethod.CARD_INTL.value):
        card_number = "".join(ch for ch in (data.get("card_number") or "") if ch.isdigit())
        if len(card_number) < 15:
            raise ValidationError("Enter a valid card number")
        if not data.get("expiry") or not data.get("cvv"):
            raise ValidationError("Card expiry and CVV are required")
        outcome = TEST_CARDS.get(card_number, "success" if card_number.startswith("4") else "declined")
        if outcome == "success":
            return "success", "Card authorised (sandbox)"
        if outcome == "insufficient_funds":
            return "declined", "Card declined: insufficient funds"
        return "declined", "Card declined by issuer"
    if method.startswith("mfs_"):
        number = "".join(ch for ch in (data.get("mfs_number") or "") if ch.isdigit())
        if len(number) != 11 or not number.startswith("01"):
            raise ValidationError("Enter a valid 11-digit mobile wallet number")
        outcome = TEST_MFS.get(number, "success")
        if outcome == "success":
            return "success", "Wallet payment authorised (sandbox)"
        if outcome == "pending":
            return "pending", "Wallet payment pending confirmation"
        return "declined", "Wallet payment declined"
    if method == PaymentMethod.BANK.value:
        return "success", "Internet banking authorised (sandbox)"
    return "success", "Payment authorised (sandbox)"


def mark_pending(db: Session, payment: Payment, method: str, message: str) -> Payment:
    if payment.status not in (PaymentStatus.CREATED.value, PaymentStatus.PENDING.value):
        raise ConflictError("Payment is not awaiting confirmation")
    payment.status = PaymentStatus.PENDING.value
    payment.method = method
    payment.channel = METHOD_CHANNELS.get(method)
    db.add(
        PaymentEvent(
            payment_id=payment.id,
            type="payment.pending",
            payload={"method": method, "message": message},
        )
    )
    db.commit()
    db.refresh(payment)
    return payment


def mark_paid(
    db: Session,
    payment: Payment,
    method: str,
    *,
    actor: str = "checkout",
    ip_address: str | None = None,
) -> Payment:
    if payment.status in (PaymentStatus.CAPTURED.value, PaymentStatus.REFUNDED.value):
        raise ConflictError("Payment is already captured")
    if payment.status in (PaymentStatus.FAILED.value, PaymentStatus.CANCELLED.value):
        raise ConflictError("Payment is no longer payable")
    if payment.expires_at < datetime.now(timezone.utc):
        payment.status = PaymentStatus.EXPIRED.value
        db.add(PaymentEvent(payment_id=payment.id, type="payment.expired", payload={}))
        db.commit()
        raise AppError(410, "Checkout session expired", "expired")
    if method not in METHOD_LABELS:
        raise ValidationError("Unsupported payment method")

    merchant = db.get(Merchant, payment.merchant_id)
    if merchant is None:
        raise NotFoundError("Merchant not found")
    quote = fees.quote(merchant, payment.amount_minor, method)

    payment.method = method
    payment.channel = METHOD_CHANNELS.get(method)
    payment.fee_minor = quote["fee_minor"]
    payment.net_minor = quote["net_minor"]
    payment.status = PaymentStatus.CAPTURED.value
    payment.paid_at = datetime.now(timezone.utc)
    ledger.capture_payment(db, payment)
    db.add(
        PaymentEvent(
            payment_id=payment.id,
            type="payment.captured",
            payload={
                "method": method,
                "fee_minor": payment.fee_minor,
                "net_minor": payment.net_minor,
                "actor": actor,
            },
        )
    )
    db.commit()
    db.refresh(payment)

    webhooks.enqueue(
        db,
        merchant.id,
        "payment.captured",
        {
            "event": "payment.captured",
            "data": {
                "id": payment.id,
                "reference": payment.reference,
                "amount_minor": payment.amount_minor,
                "fee_minor": payment.fee_minor,
                "net_minor": payment.net_minor,
                "currency": payment.currency,
                "method": payment.method,
                "status": payment.status,
                "paid_at": payment.paid_at.isoformat() if payment.paid_at else None,
            },
        },
    )
    db.commit()
    return payment


def fail_payment(db: Session, payment: Payment, method: str, message: str) -> Payment:
    payment.status = PaymentStatus.FAILED.value
    payment.method = method
    payment.channel = METHOD_CHANNELS.get(method)
    db.add(
        PaymentEvent(
            payment_id=payment.id,
            type="payment.failed",
            payload={"method": method, "message": message},
        )
    )
    db.commit()
    db.refresh(payment)
    webhooks.enqueue(
        db,
        payment.merchant_id,
        "payment.failed",
        {
            "event": "payment.failed",
            "data": {
                "id": payment.id,
                "reference": payment.reference,
                "status": payment.status,
                "message": message,
            },
        },
    )
    db.commit()
    return payment


def refund(
    db: Session,
    payment: Payment,
    amount_minor: int | None,
    reason: str | None,
) -> Refund:
    if payment.status not in (
        PaymentStatus.CAPTURED.value,
        PaymentStatus.PARTIALLY_REFUNDED.value,
    ):
        raise ConflictError("Only captured payments can be refunded")
    refundable = payment.amount_minor - payment.refunded_minor
    amount = refundable if amount_minor is None else amount_minor
    if amount <= 0 or amount > refundable:
        raise ValidationError(f"Refund amount must be between 1 and {refundable} minor units")

    fee_reversal = min(
        payment.fee_minor - payment.fee_refunded_minor,
        fees.refund_fee_reversal(payment, amount),
    )
    refund = Refund(
        payment_id=payment.id,
        amount_minor=amount,
        fee_reversed_minor=fee_reversal,
        status="succeeded",
        reason=reason,
        processed_at=datetime.now(timezone.utc),
    )
    db.add(refund)
    payment.refunded_minor += amount
    payment.fee_refunded_minor += fee_reversal
    payment.status = (
        PaymentStatus.REFUNDED.value
        if payment.refunded_minor >= payment.amount_minor
        else PaymentStatus.PARTIALLY_REFUNDED.value
    )
    ledger.refund_payment(db, payment, amount, fee_reversal)
    db.add(
        PaymentEvent(
            payment_id=payment.id,
            type="payment.refunded",
            payload={
                "amount_minor": amount,
                "fee_reversed_minor": fee_reversal,
                "reason": reason,
                "status": payment.status,
            },
        )
    )
    db.commit()
    db.refresh(refund)
    db.refresh(payment)
    webhooks.enqueue(
        db,
        payment.merchant_id,
        "payment.refunded",
        {
            "event": "payment.refunded",
            "data": {
                "id": payment.id,
                "reference": payment.reference,
                "refund_id": refund.id,
                "amount_minor": amount,
                "status": payment.status,
            },
        },
    )
    db.commit()
    return refund


def serialize_payment(payment: Payment) -> PaymentOut:
    data = PaymentOut.model_validate(payment)
    return data.model_copy(
        update={
            "checkout_url": f"{settings.public_web_url}/checkout/{payment.checkout_token}",
            "customer_name": payment.customer.name if payment.customer else None,
            "customer_email": payment.customer.email if payment.customer else None,
        }
    )


def serialize_payment_detail(payment: Payment) -> PaymentDetailOut:
    data = PaymentDetailOut.model_validate(payment)
    return data.model_copy(
        update={
            "checkout_url": f"{settings.public_web_url}/checkout/{payment.checkout_token}",
            "customer_name": payment.customer.name if payment.customer else None,
            "customer_email": payment.customer.email if payment.customer else None,
        }
    )
