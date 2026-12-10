from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from app.enums import DEFAULT_FEE_BPS, PaymentMethod
from app.models import Merchant, Payment


def bps_for_method(merchant: Merchant, method: str) -> int:
    if method == PaymentMethod.CARD.value:
        return merchant.card_fee_bps
    if method == PaymentMethod.CARD_INTL.value:
        return merchant.card_intl_fee_bps
    if method.startswith("mfs_"):
        return merchant.mfs_fee_bps
    if method == PaymentMethod.BANK.value:
        return merchant.bank_fee_bps
    return DEFAULT_FEE_BPS.get(method, 200)


def calculate_fee(amount_minor: int, bps: int) -> int:
    if amount_minor < 0:
        raise ValueError("amount cannot be negative")
    if bps < 0:
        raise ValueError("bps cannot be negative")
    value = (Decimal(amount_minor) * Decimal(bps) / Decimal(10_000)).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
    return int(value)


def quote(merchant: Merchant, amount_minor: int, method: str) -> dict[str, int]:
    bps = bps_for_method(merchant, method)
    fee = calculate_fee(amount_minor, bps)
    return {
        "fee_minor": fee,
        "net_minor": amount_minor - fee,
        "fee_bps": bps,
    }


def refund_fee_reversal(payment: Payment, refund_amount_minor: int) -> int:
    if payment.amount_minor <= 0:
        return 0
    reversed_fee = (Decimal(payment.fee_minor) * Decimal(refund_amount_minor) / Decimal(payment.amount_minor)).quantize(
        Decimal("1"), rounding=ROUND_HALF_UP
    )
    return min(payment.fee_minor, int(reversed_fee))
