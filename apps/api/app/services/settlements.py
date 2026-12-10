from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from eth_utils import keccak, to_hex
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.enums import PaymentStatus, SettlementSpeed, SettlementStatus
from app.errors import AppError, NotFoundError
from app.models import LedgerEntry, Merchant, Payment, Settlement, SettlementItem
from app.schemas import SettlementProofOut
from app.services import chain, ledger, merkle, webhooks


def _cutoff(speed: str) -> datetime:
    now = datetime.now(timezone.utc)
    if speed == SettlementSpeed.T0.value:
        return now
    if speed == SettlementSpeed.T2.value:
        return now - timedelta(days=2)
    return now - timedelta(days=1)


def create_settlement(db: Session, merchant: Merchant, speed: str = "t1") -> Settlement:
    if speed not in {item.value for item in SettlementSpeed}:
        raise AppError(422, "Invalid settlement speed", "validation_error")
    cutoff = _cutoff(speed)
    payments = db.scalars(
        select(Payment)
        .where(
            Payment.merchant_id == merchant.id,
            Payment.status == PaymentStatus.CAPTURED.value,
            Payment.settlement_id.is_(None),
            Payment.refunded_minor == 0,
            Payment.paid_at.is_not(None),
            Payment.paid_at <= cutoff,
        )
        .order_by(Payment.paid_at)
    ).all()
    if not payments:
        raise AppError(
            400,
            "No captured payments are eligible for settlement at this speed",
            "no_eligible_payments",
        )

    now = datetime.now(timezone.utc)
    batch_id = to_hex(keccak(text=f"{merchant.id}:{now.isoformat()}:{uuid4()}"))
    gross = sum(payment.amount_minor for payment in payments)
    fee_total = sum(payment.fee_minor for payment in payments)
    net_total = sum(payment.net_minor for payment in payments)
    leaves = [
        merkle.canonical_leaf(
            payment.id,
            merchant.id,
            payment.amount_minor,
            payment.fee_minor,
            payment.net_minor,
            payment.currency,
        )
        for payment in payments
    ]
    root = merkle.merkle_root(leaves)

    settlement = Settlement(
        merchant_id=merchant.id,
        batch_id=batch_id,
        status=SettlementStatus.PENDING.value,
        speed=speed,
        currency=merchant.country == "BD" and "BDT" or "BDT",
        gross_minor=gross,
        fee_minor=fee_total,
        refund_minor=0,
        net_minor=net_total,
        item_count=len(payments),
        period_start=payments[0].paid_at or now,
        period_end=now,
        merkle_root=root,
        anchor_metadata={"contract": "SettlementRegistry", "version": "1.0.0"},
    )
    db.add(settlement)
    db.flush()

    for position, (payment, leaf) in enumerate(zip(payments, leaves, strict=True)):
        db.add(
            SettlementItem(
                settlement_id=settlement.id,
                payment_id=payment.id,
                position=position,
                gross_minor=payment.amount_minor,
                fee_minor=payment.fee_minor,
                net_minor=payment.net_minor,
                leaf_hash=leaf,
            )
        )
        payment.settlement_id = settlement.id

    db.commit()
    db.refresh(settlement)
    return anchor_settlement(db, settlement)


def anchor_settlement(db: Session, settlement: Settlement) -> Settlement:
    if settlement.status == SettlementStatus.ANCHORED.value and settlement.anchor_tx_hash:
        return settlement
    metadata_uri = f"anchorpay://settlements/{settlement.id}"
    result = chain.chain.anchor_batch(
        batch_id=settlement.batch_id,
        merkle_root=settlement.merkle_root or "",
        total_net_minor=settlement.net_minor,
        item_count=settlement.item_count,
        currency=settlement.currency,
        metadata_uri=metadata_uri,
    )
    settlement.chain_mode = result["mode"]
    settlement.anchor_metadata = {
        **(settlement.anchor_metadata or {}),
        "message": result.get("message"),
        "metadata_uri": metadata_uri,
    }
    if result["mode"] == "error":
        settlement.status = SettlementStatus.FAILED.value
        settlement.failure_reason = result.get("message") or "Anchor failed"
        db.commit()
        db.refresh(settlement)
        return settlement

    settlement.status = SettlementStatus.ANCHORED.value
    settlement.anchor_tx_hash = result.get("tx_hash")
    settlement.anchor_block = result.get("block_number")
    settlement.anchored_at = datetime.now(timezone.utc)
    settlement.failure_reason = None

    existing_entry = db.scalar(select(LedgerEntry.id).where(LedgerEntry.settlement_id == settlement.id).limit(1))
    if existing_entry is None:
        ledger.settle_merchant(db, settlement)

    db.commit()
    db.refresh(settlement)

    webhooks.enqueue(
        db,
        settlement.merchant_id,
        "settlement.anchored",
        {
            "event": "settlement.anchored",
            "data": {
                "id": settlement.id,
                "batch_id": settlement.batch_id,
                "net_minor": settlement.net_minor,
                "currency": settlement.currency,
                "merkle_root": settlement.merkle_root,
                "chain_mode": settlement.chain_mode,
                "tx_hash": settlement.anchor_tx_hash,
                "item_count": settlement.item_count,
            },
        },
    )
    db.commit()
    return settlement


def mark_settlement_paid(db: Session, settlement: Settlement) -> Settlement:
    if settlement.status not in (SettlementStatus.ANCHORED.value, SettlementStatus.PAID.value):
        raise AppError(409, "Settlement must be anchored before it can be paid", "invalid_state")
    if settlement.status == SettlementStatus.PAID.value:
        return settlement
    settlement.status = SettlementStatus.PAID.value
    settlement.paid_at = datetime.now(timezone.utc)
    settlement.bank_reference = f"BANK-{uuid4().hex[:12].upper()}"
    db.commit()
    db.refresh(settlement)
    webhooks.enqueue(
        db,
        settlement.merchant_id,
        "settlement.paid",
        {
            "event": "settlement.paid",
            "data": {
                "id": settlement.id,
                "batch_id": settlement.batch_id,
                "net_minor": settlement.net_minor,
                "bank_reference": settlement.bank_reference,
            },
        },
    )
    db.commit()
    return settlement


def get_settlement(db: Session, settlement_id: str) -> Settlement:
    settlement = db.get(Settlement, settlement_id)
    if settlement is None:
        raise NotFoundError("Settlement not found")
    return settlement


def proof_for_payment(db: Session, settlement: Settlement, payment_id: str) -> SettlementProofOut:
    items = db.scalars(
        select(SettlementItem).where(SettlementItem.settlement_id == settlement.id).order_by(SettlementItem.position)
    ).all()
    if not items:
        raise AppError(400, "Settlement has no items", "empty_settlement")
    item = next((row for row in items if row.payment_id == payment_id), None)
    if item is None:
        raise NotFoundError("Payment is not part of this settlement")
    leaves = [row.leaf_hash for row in items]
    proof = merkle.merkle_proof(leaves, item.position)
    verified_local = merkle.verify_proof(settlement.merkle_root or "", item.leaf_hash, proof)
    if not verified_local:
        raise AppError(500, "Merkle proof failed local verification", "proof_invalid")
    verified_onchain = chain.chain.verify_onchain(settlement.batch_id, item.leaf_hash, proof)
    return SettlementProofOut(
        settlement_id=settlement.id,
        batch_id=settlement.batch_id,
        merkle_root=settlement.merkle_root or "",
        leaf=item.leaf_hash,
        proof=proof,
        contract_address=chain.chain.registry.address if chain.chain.registry else None,
        tx_hash=settlement.anchor_tx_hash,
        block_number=settlement.anchor_block,
        chain_mode=settlement.chain_mode or "simulated",
        verified_onchain=verified_onchain,
        payment_id=item.payment_id,
        amount_minor=item.gross_minor,
        net_minor=item.net_minor,
        currency=settlement.currency,
        anchored_at=settlement.anchored_at,
    )
