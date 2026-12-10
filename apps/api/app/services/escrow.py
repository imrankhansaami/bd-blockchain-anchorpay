from __future__ import annotations

from datetime import datetime, timedelta, timezone

from eth_utils import keccak, to_hex
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.enums import EscrowStatus
from app.errors import AppError, ConflictError, NotFoundError
from app.models import Dispute, Escrow, Merchant
from app.schemas import EscrowCreate
from app.services import chain, ledger, webhooks


def _onchain_order_id(merchant_id: str, order_id: str) -> str:
    return to_hex(keccak(text=f"{merchant_id}:{order_id}"))


def create_escrow(db: Session, merchant: Merchant, payload: EscrowCreate) -> Escrow:
    existing = db.scalar(select(Escrow).where(Escrow.merchant_id == merchant.id, Escrow.order_id == payload.order_id))
    if existing is not None:
        raise ConflictError(f"Escrow for order '{payload.order_id}' already exists")
    onchain_id = _onchain_order_id(merchant.id, payload.order_id)
    release_after = datetime.now(timezone.utc) + timedelta(hours=payload.release_after_hours, seconds=30)
    seller_address = chain.chain.seller_address()
    if chain.chain.mode == "rpc" and not seller_address:
        raise AppError(502, "Escrow seller wallet is not configured", "chain_config")

    result = chain.chain.create_escrow(
        order_id=onchain_id,
        seller_address=seller_address or "0x0000000000000000000000000000000000000000",
        amount_minor=payload.amount_minor,
        fee_minor=payload.fee_minor,
        release_after=int(release_after.timestamp()),
        metadata_uri=f"anchorpay://escrows/{onchain_id}",
    )
    if result["mode"] == "error":
        raise AppError(502, f"On-chain escrow failed: {result['message']}", "chain_error")

    escrow = Escrow(
        merchant_id=merchant.id,
        order_id=payload.order_id,
        onchain_order_id=onchain_id,
        buyer_name=payload.buyer_name,
        buyer_email=str(payload.buyer_email) if payload.buyer_email else None,
        seller_name=payload.seller_name,
        seller_email=str(payload.seller_email) if payload.seller_email else None,
        amount_minor=payload.amount_minor,
        fee_minor=payload.fee_minor,
        currency="BDT",
        status=EscrowStatus.FUNDED.value,
        release_after=release_after,
        chain_mode=result["mode"],
        funding_tx_hash=result.get("tx_hash"),
        metadata_json=payload.metadata,
        funded_at=datetime.now(timezone.utc),
    )
    db.add(escrow)
    db.flush()
    ledger.escrow_fund(db, escrow.id, merchant.id, payload.amount_minor, payload.fee_minor)
    db.commit()
    db.refresh(escrow)
    _enqueue(db, escrow, "escrow.funded", "funded")
    return escrow


def get_escrow(db: Session, escrow_id: str) -> Escrow:
    escrow = db.get(Escrow, escrow_id)
    if escrow is None:
        raise NotFoundError("Escrow not found")
    return escrow


def release_escrow(db: Session, escrow: Escrow) -> Escrow:
    if escrow.status != EscrowStatus.FUNDED.value:
        raise ConflictError("Only funded escrows can be released")
    result = chain.chain.release_escrow(escrow.onchain_order_id)
    if result["mode"] == "error":
        raise AppError(502, f"On-chain release failed: {result['message']}", "chain_error")
    escrow.status = EscrowStatus.RELEASED.value
    escrow.released_at = datetime.now(timezone.utc)
    escrow.resolution_tx_hash = result.get("tx_hash")
    ledger.escrow_release(db, escrow.id, escrow.merchant_id, escrow.amount_minor, escrow.fee_minor)
    db.commit()
    db.refresh(escrow)
    _enqueue(db, escrow, "escrow.released", "released")
    return escrow


def refund_escrow(db: Session, escrow: Escrow) -> Escrow:
    if escrow.status not in (EscrowStatus.FUNDED.value, EscrowStatus.DISPUTED.value):
        raise ConflictError("Only funded or disputed escrows can be refunded")
    result = chain.chain.refund_escrow(escrow.onchain_order_id)
    if result["mode"] == "error":
        raise AppError(502, f"On-chain refund failed: {result['message']}", "chain_error")
    escrow.status = EscrowStatus.REFUNDED.value
    escrow.resolution_tx_hash = result.get("tx_hash")
    ledger.escrow_refund(db, escrow.id, escrow.amount_minor, escrow.fee_minor)
    db.commit()
    db.refresh(escrow)
    _enqueue(db, escrow, "escrow.refunded", "refunded")
    return escrow


def dispute_escrow(db: Session, escrow: Escrow, reason: str) -> Dispute:
    if escrow.status != EscrowStatus.FUNDED.value:
        raise ConflictError("Only funded escrows can be disputed")
    result = chain.chain.dispute_escrow(escrow.onchain_order_id, reason)
    if result["mode"] == "error":
        raise AppError(502, f"On-chain dispute failed: {result['message']}", "chain_error")
    dispute = Dispute(escrow_id=escrow.id, reason=reason, status="open")
    db.add(dispute)
    escrow.status = EscrowStatus.DISPUTED.value
    db.commit()
    db.refresh(dispute)
    _enqueue(db, escrow, "escrow.disputed", "disputed")
    return dispute


def resolve_escrow(
    db: Session,
    escrow: Escrow,
    *,
    release_to_seller: bool,
    notes: str | None = None,
) -> Escrow:
    if escrow.status != EscrowStatus.DISPUTED.value:
        raise ConflictError("Only disputed escrows can be resolved")
    result = chain.chain.resolve_escrow(escrow.onchain_order_id, release_to_seller)
    if result["mode"] == "error":
        raise AppError(502, f"On-chain resolution failed: {result['message']}", "chain_error")
    escrow.status = EscrowStatus.RESOLVED.value
    escrow.resolution_tx_hash = result.get("tx_hash")
    if release_to_seller:
        ledger.escrow_release(db, escrow.id, escrow.merchant_id, escrow.amount_minor, escrow.fee_minor)
    else:
        ledger.escrow_refund(db, escrow.id, escrow.amount_minor, escrow.fee_minor)
    for dispute in escrow.disputes:
        if dispute.status == "open":
            dispute.status = "resolved_release" if release_to_seller else "resolved_refund"
            dispute.resolution_notes = notes
            dispute.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(escrow)
    _enqueue(db, escrow, "escrow.resolved", "resolved")
    return escrow


def _enqueue(db: Session, escrow: Escrow, event: str, status: str) -> None:
    webhooks.enqueue(
        db,
        escrow.merchant_id,
        event,
        {
            "event": event,
            "data": {
                "id": escrow.id,
                "order_id": escrow.order_id,
                "amount_minor": escrow.amount_minor,
                "status": status,
                "chain_mode": escrow.chain_mode,
            },
        },
    )
    db.commit()
