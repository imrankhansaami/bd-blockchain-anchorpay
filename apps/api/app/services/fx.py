from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import ROUND_DOWN, Decimal
from uuid import uuid4

from sqlalchemy.orm import Session

from app.enums import PayoutStatus
from app.errors import AppError
from app.models import FxQuote, Merchant, Payout
from app.services import fees, ledger

CORRIDORS: dict[str, dict] = {
    "USD": {"rate": 122.50, "corridor": "BD-US", "name": "United States", "fee_bps": 150},
    "AED": {"rate": 33.35, "corridor": "BD-AE", "name": "United Arab Emirates", "fee_bps": 150},
    "SGD": {"rate": 91.20, "corridor": "BD-SG", "name": "Singapore", "fee_bps": 150},
    "EUR": {"rate": 132.80, "corridor": "BD-EU", "name": "Eurozone", "fee_bps": 150},
}

MIN_FX_FEE_MINOR = 50_000  # BDT 500
QUOTE_TTL_MINUTES = 15


def quote(db: Session, merchant: Merchant, to_currency: str, amount_minor: int) -> FxQuote:
    corridor = CORRIDORS.get(to_currency)
    if corridor is None:
        raise AppError(422, "Unsupported payout currency", "unsupported_currency")
    fee = max(fees.calculate_fee(amount_minor, corridor["fee_bps"]), MIN_FX_FEE_MINOR)
    if fee >= amount_minor:
        raise AppError(422, "Amount is too small to cover the cross-border fee", "amount_too_small")
    net_bdt = amount_minor - fee
    receive = int(
        (Decimal(net_bdt) / Decimal(str(corridor["rate"])) * Decimal(100)).to_integral_value(rounding=ROUND_DOWN)
    )
    record = FxQuote(
        merchant_id=merchant.id,
        from_currency="BDT",
        to_currency=to_currency,
        amount_minor=amount_minor,
        rate=corridor["rate"],
        fee_minor=fee,
        receive_amount_minor=receive,
        corridor=corridor["corridor"],
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=QUOTE_TTL_MINUTES),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def create_payout(
    db: Session,
    merchant: Merchant,
    *,
    amount_minor: int,
    destination_type: str,
    destination_name: str,
    destination_account: str,
    to_currency: str | None,
    purpose: str,
) -> Payout:
    balance = ledger.merchant_balance(db, merchant.id)
    if amount_minor > balance:
        raise AppError(
            422,
            f"Insufficient available balance. Available: {balance} minor units",
            "insufficient_balance",
        )
    quote_record: FxQuote | None = None
    fee = 0
    fx_rate = None
    receive_amount = None
    receive_currency = None
    corridor = None
    if to_currency:
        quote_record = quote(db, merchant, to_currency, amount_minor)
        fee = quote_record.fee_minor
        fx_rate = quote_record.rate
        receive_amount = quote_record.receive_amount_minor
        receive_currency = quote_record.to_currency
        corridor = quote_record.corridor
    if fee >= amount_minor:
        raise AppError(422, "Payout fee exceeds amount", "amount_too_small")

    masked = f"****{destination_account[-4:]}" if len(destination_account) >= 4 else "****"
    payout = Payout(
        merchant_id=merchant.id,
        reference=f"PO-{uuid4().hex[:12].upper()}",
        amount_minor=amount_minor,
        fee_minor=fee,
        currency="BDT",
        destination_type=destination_type,
        destination_name=destination_name,
        destination_masked=masked,
        corridor=corridor,
        fx_rate=fx_rate,
        receive_amount_minor=receive_amount,
        receive_currency=receive_currency,
        status=PayoutStatus.PENDING.value,
        details={
            "purpose": purpose,
            "quote_id": quote_record.id if quote_record else None,
            "compliance": [
                "Merchant KYB approved",
                "Beneficiary sanctions screening (sandbox)",
                "Purpose code captured",
                "AD bank / partner approval required for live FX",
            ],
        },
    )
    db.add(payout)
    db.flush()
    ledger.payout(db, payout.id, merchant.id, amount_minor, fee)
    db.commit()
    db.refresh(payout)
    return payout
