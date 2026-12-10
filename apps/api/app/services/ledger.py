from __future__ import annotations

from collections.abc import Iterable
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.enums import LedgerAccountType, LedgerDirection
from app.models import LedgerAccount, LedgerEntry, Payment, Settlement

GATEWAY_CASH = "gateway_cash"
FEE_REVENUE = "fee_revenue"
ESCROW_LIABILITY = "escrow_liability"
PAYOUT_CLEARING = "payout_clearing"

ACCOUNT_LABELS = {
    GATEWAY_CASH: ("Gateway settlement cash", LedgerAccountType.ASSET),
    FEE_REVENUE: ("Fee revenue", LedgerAccountType.REVENUE),
    ESCROW_LIABILITY: ("Marketplace escrow liability", LedgerAccountType.LIABILITY),
    PAYOUT_CLEARING: ("Payout clearing", LedgerAccountType.LIABILITY),
}


def merchant_payable_code(merchant_id: str) -> str:
    return f"merchant_payable:{merchant_id}"


def _account(
    db: Session,
    code: str,
    *,
    currency: str = "BDT",
    merchant_id: str | None = None,
) -> LedgerAccount:
    account = db.scalar(select(LedgerAccount).where(LedgerAccount.code == code))
    if account is not None:
        return account
    if code in ACCOUNT_LABELS:
        name, account_type = ACCOUNT_LABELS[code]
    elif code.startswith("merchant_payable:"):
        name = "Merchant payable"
        account_type = LedgerAccountType.LIABILITY
    else:
        name = code.replace("_", " ").title()
        account_type = LedgerAccountType.LIABILITY
    account = LedgerAccount(
        code=code,
        name=name,
        type=account_type.value,
        currency=currency,
        merchant_id=merchant_id,
    )
    db.add(account)
    db.flush()
    return account


def post(
    db: Session,
    entries: Iterable[dict],
    *,
    description: str,
    transaction_id: str | None = None,
    payment_id: str | None = None,
    settlement_id: str | None = None,
    escrow_id: str | None = None,
    payout_id: str | None = None,
    currency: str = "BDT",
) -> str:
    """Post a balanced double-entry transaction.

    Each entry needs: account (code), direction ("debit"/"credit"), amount_minor,
    and optionally merchant_id, description.
    """
    rows = list(entries)
    if not rows:
        raise ValueError("ledger transaction requires at least one entry")
    debits = sum(int(row["amount_minor"]) for row in rows if row["direction"] == "debit")
    credits = sum(int(row["amount_minor"]) for row in rows if row["direction"] == "credit")
    if debits != credits:
        raise ValueError(f"unbalanced ledger transaction: debits={debits} credits={credits}")
    if debits <= 0:
        raise ValueError("ledger transaction amount must be positive")

    txn_id = transaction_id or str(uuid4())
    for row in rows:
        amount = int(row["amount_minor"])
        if amount <= 0:
            continue
        account = _account(
            db,
            row["account"],
            currency=currency,
            merchant_id=row.get("merchant_id"),
        )
        db.add(
            LedgerEntry(
                transaction_id=txn_id,
                account_id=account.id,
                direction=row["direction"],
                amount_minor=amount,
                currency=currency,
                payment_id=payment_id,
                settlement_id=settlement_id,
                escrow_id=escrow_id,
                payout_id=payout_id,
                description=row.get("description", description),
            )
        )
    db.flush()
    return txn_id


def capture_payment(db: Session, payment: Payment) -> str:
    return post(
        db,
        [
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": payment.amount_minor,
                "description": f"Capture {payment.reference}",
            },
            {
                "account": merchant_payable_code(payment.merchant_id),
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": payment.net_minor,
                "merchant_id": payment.merchant_id,
                "description": f"Merchant payable for {payment.reference}",
            },
            {
                "account": FEE_REVENUE,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": payment.fee_minor,
                "description": f"Fee for {payment.reference}",
            },
        ],
        description=f"Payment captured {payment.reference}",
        payment_id=payment.id,
        currency=payment.currency,
    )


def refund_payment(db: Session, payment: Payment, refund_amount: int, fee_reversed: int) -> str:
    merchant_share = refund_amount - fee_reversed
    return post(
        db,
        [
            {
                "account": merchant_payable_code(payment.merchant_id),
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": merchant_share,
                "merchant_id": payment.merchant_id,
                "description": f"Refund {payment.reference}",
            },
            {
                "account": FEE_REVENUE,
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": fee_reversed,
                "description": f"Fee reversal {payment.reference}",
            },
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": refund_amount,
                "description": f"Refund cash out {payment.reference}",
            },
        ],
        description=f"Refund {payment.reference}",
        payment_id=payment.id,
        currency=payment.currency,
    )


def settle_merchant(db: Session, settlement: Settlement) -> str:
    return post(
        db,
        [
            {
                "account": merchant_payable_code(settlement.merchant_id),
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": settlement.net_minor,
                "merchant_id": settlement.merchant_id,
                "description": f"Settlement {settlement.batch_id[:10]}",
            },
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": settlement.net_minor,
                "description": f"Bank payout {settlement.batch_id[:10]}",
            },
        ],
        description=f"Settlement {settlement.batch_id[:10]}",
        settlement_id=settlement.id,
        currency=settlement.currency,
    )


def escrow_fund(db: Session, escrow_id: str, merchant_id: str, amount: int, fee: int) -> str:
    return post(
        db,
        [
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": amount + fee,
                "description": "Escrow funding",
            },
            {
                "account": ESCROW_LIABILITY,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": amount + fee,
                "description": "Escrow liability",
            },
        ],
        description="Marketplace escrow funded",
        escrow_id=escrow_id,
        currency="BDT",
    )


def escrow_release(db: Session, escrow_id: str, merchant_id: str, amount: int, fee: int) -> str:
    return post(
        db,
        [
            {
                "account": ESCROW_LIABILITY,
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": amount + fee,
                "description": "Escrow release",
            },
            {
                "account": merchant_payable_code(merchant_id),
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": amount,
                "merchant_id": merchant_id,
                "description": "Seller payable from escrow",
            },
            {
                "account": FEE_REVENUE,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": fee,
                "description": "Escrow fee",
            },
        ],
        description="Marketplace escrow released",
        escrow_id=escrow_id,
        currency="BDT",
    )


def escrow_refund(db: Session, escrow_id: str, amount: int, fee: int) -> str:
    return post(
        db,
        [
            {
                "account": ESCROW_LIABILITY,
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": amount + fee,
                "description": "Escrow refund",
            },
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": amount + fee,
                "description": "Escrow refund cash out",
            },
        ],
        description="Marketplace escrow refunded",
        escrow_id=escrow_id,
        currency="BDT",
    )


def payout(db: Session, payout_id: str, merchant_id: str, amount: int, fee: int) -> str:
    return post(
        db,
        [
            {
                "account": merchant_payable_code(merchant_id),
                "direction": LedgerDirection.DEBIT.value,
                "amount_minor": amount,
                "merchant_id": merchant_id,
                "description": "Payout debit",
            },
            {
                "account": GATEWAY_CASH,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": max(amount - fee, 0),
                "description": "Payout cash out",
            },
            {
                "account": FEE_REVENUE,
                "direction": LedgerDirection.CREDIT.value,
                "amount_minor": fee,
                "description": "Payout fee",
            },
        ],
        description="Merchant payout",
        payout_id=payout_id,
        currency="BDT",
    )


def account_balance(db: Session, code: str) -> int:
    account = db.scalar(select(LedgerAccount).where(LedgerAccount.code == code))
    if account is None:
        return 0
    debits = db.scalar(
        select(func.coalesce(func.sum(LedgerEntry.amount_minor), 0)).where(
            LedgerEntry.account_id == account.id,
            LedgerEntry.direction == LedgerDirection.DEBIT.value,
        )
    )
    credits = db.scalar(
        select(func.coalesce(func.sum(LedgerEntry.amount_minor), 0)).where(
            LedgerEntry.account_id == account.id,
            LedgerEntry.direction == LedgerDirection.CREDIT.value,
        )
    )
    if account.type in (LedgerAccountType.ASSET.value, LedgerAccountType.EXPENSE.value):
        return int(debits or 0) - int(credits or 0)
    return int(credits or 0) - int(debits or 0)


def merchant_balance(db: Session, merchant_id: str) -> int:
    return account_balance(db, merchant_payable_code(merchant_id))


def trial_balance(db: Session) -> list[dict]:
    accounts = db.scalars(select(LedgerAccount).order_by(LedgerAccount.code)).all()
    return [
        {
            "code": account.code,
            "name": account.name,
            "type": account.type,
            "balance_minor": account_balance(db, account.code),
        }
        for account in accounts
    ]
