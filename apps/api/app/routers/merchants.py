from __future__ import annotations

import json
from datetime import datetime, timezone

from eth_utils import keccak, to_hex
from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.deps import get_client_ip, get_current_merchant
from app.enums import KycStatus, MerchantStatus, SettlementStatus
from app.errors import ConflictError, NotFoundError
from app.models import ApiKey, LedgerAccount, LedgerEntry, Merchant, Payment, Settlement, Store
from app.schemas import (
    ApiKeyCreate,
    ApiKeyCreated,
    ApiKeyOut,
    KycSubmit,
    MerchantOut,
    MerchantUpdate,
    StoreOut,
)
from app.security import generate_api_key, mask_account
from app.services import audit, ledger

router = APIRouter(prefix="/merchants", tags=["merchants"])


@router.get("/me", response_model=MerchantOut)
def get_merchant(merchant: Merchant = Depends(get_current_merchant)) -> MerchantOut:
    return MerchantOut.model_validate(merchant)


@router.patch("/me", response_model=MerchantOut)
def update_merchant(
    payload: MerchantUpdate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> MerchantOut:
    data = payload.model_dump(exclude_unset=True)
    if "payout_account" in data:
        account = data.pop("payout_account")
        if account:
            merchant.payout_account_masked = mask_account(account)
    for field, value in data.items():
        if value is not None:
            setattr(merchant, field, value)
    audit.log(
        db,
        action="merchant.update",
        entity_type="merchant",
        entity_id=merchant.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"fields": list(data.keys())},
    )
    db.commit()
    db.refresh(merchant)
    return MerchantOut.model_validate(merchant)


@router.post("/me/kyc", response_model=MerchantOut)
def submit_kyc(
    payload: KycSubmit,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> MerchantOut:
    merchant.business_type = payload.business_type
    merchant.payout_bank = payload.payout_bank
    merchant.payout_account_name = payload.payout_account_name
    merchant.payout_account_masked = mask_account(payload.payout_account)
    package = {
        "merchant_id": merchant.id,
        "business_name": merchant.legal_name,
        "business_type": payload.business_type,
        "bank": payload.payout_bank,
        "account_name": payload.payout_account_name,
        "documents": payload.documents,
        "submitted_at": datetime.now(timezone.utc).isoformat(),
    }
    merchant.kyc_hash = to_hex(keccak(text=json.dumps(package, sort_keys=True)))
    merchant.kyc_status = KycStatus.PENDING.value
    merchant.kyc_note = None
    # Local development auto-approves so the full flow is testable without an
    # operations console. Production keeps the merchant pending for review.
    if settings.auto_approve_merchants:
        merchant.kyc_status = KycStatus.APPROVED.value
        merchant.status = MerchantStatus.ACTIVE.value
        merchant.approved_at = datetime.now(timezone.utc)
    audit.log(
        db,
        action="merchant.kyc_submitted",
        entity_type="merchant",
        entity_id=merchant.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"kyc_hash": merchant.kyc_hash, "documents": payload.documents},
    )
    db.commit()
    db.refresh(merchant)
    return MerchantOut.model_validate(merchant)


@router.get("/me/safety", response_model=dict)
def safety_check(merchant: Merchant = Depends(get_current_merchant)) -> dict:
    return {
        "merchant_status": merchant.status,
        "kyc_status": merchant.kyc_status,
        "pci_scope": "SAQ-A hosted checkout",
        "card_data_handling": "never touches BD Blockchain AnchorPay servers",
        "webhook_signing": "HMAC-SHA256",
        "idempotency": "Idempotency-Key supported on payment creation",
        "advice": [
            "Rotate API keys every 90 days.",
            "Verify webhook signatures before fulfilling orders.",
            "Keep payout account details in the merchant profile current.",
        ],
    }


# ---------- Stores ----------


@router.get("/me/stores", response_model=list[StoreOut])
def list_stores(merchant: Merchant = Depends(get_current_merchant), db: Session = Depends(get_db)) -> list[StoreOut]:
    stores = db.scalars(select(Store).where(Store.merchant_id == merchant.id)).all()
    return [StoreOut.model_validate(store) for store in stores]


@router.post("/me/stores", response_model=StoreOut, status_code=201)
def create_store(
    payload: dict,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> StoreOut:
    name = str(payload.get("name", "")).strip()
    if len(name) < 2:
        raise ConflictError("Store name is required")
    store = Store(
        merchant_id=merchant.id,
        name=name,
        domain=payload.get("domain"),
        brand_color=payload.get("brand_color", "#0f766e"),
        support_email=payload.get("support_email"),
        support_phone=payload.get("support_phone"),
    )
    db.add(store)
    audit.log(
        db,
        action="store.created",
        entity_type="store",
        entity_id=store.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    db.refresh(store)
    return StoreOut.model_validate(store)


# ---------- API keys ----------


@router.get("/me/api-keys", response_model=list[ApiKeyOut])
def list_api_keys(merchant: Merchant = Depends(get_current_merchant), db: Session = Depends(get_db)) -> list[ApiKeyOut]:
    keys = db.scalars(select(ApiKey).where(ApiKey.merchant_id == merchant.id).order_by(ApiKey.created_at.desc())).all()
    return [ApiKeyOut.model_validate(key) for key in keys]


@router.post("/me/api-keys", response_model=ApiKeyCreated, status_code=201)
def create_api_key(
    payload: ApiKeyCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> ApiKeyCreated:
    full_key, prefix, key_hash = generate_api_key(payload.environment)
    api_key = ApiKey(
        merchant_id=merchant.id,
        name=payload.name,
        prefix=prefix,
        key_hash=key_hash,
        scopes=payload.scopes,
        environment=payload.environment,
    )
    db.add(api_key)
    audit.log(
        db,
        action="api_key.created",
        entity_type="api_key",
        entity_id=api_key.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"name": payload.name, "scopes": payload.scopes},
    )
    db.commit()
    db.refresh(api_key)
    return ApiKeyCreated(
        id=api_key.id,
        name=api_key.name,
        prefix=api_key.prefix,
        scopes=api_key.scopes,
        environment=api_key.environment,
        last_used_at=api_key.last_used_at,
        created_at=api_key.created_at,
        revoked_at=api_key.revoked_at,
        key=full_key,
    )


@router.delete("/me/api-keys/{key_id}")
def revoke_api_key(
    key_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> dict:
    api_key = db.get(ApiKey, key_id)
    if api_key is None or api_key.merchant_id != merchant.id:
        raise NotFoundError("API key not found")
    api_key.revoked_at = datetime.now(timezone.utc)
    audit.log(
        db,
        action="api_key.revoked",
        entity_type="api_key",
        entity_id=api_key.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "API key revoked"}


# ---------- Money ----------


@router.get("/me/balance")
def balance(merchant: Merchant = Depends(get_current_merchant), db: Session = Depends(get_db)) -> dict:
    available = ledger.merchant_balance(db, merchant.id)
    pending = db.scalar(
        select(func.coalesce(func.sum(Settlement.net_minor), 0)).where(
            Settlement.merchant_id == merchant.id,
            Settlement.status == SettlementStatus.ANCHORED.value,
        )
    )
    lifetime = db.scalar(
        select(func.coalesce(func.sum(Payment.net_minor), 0)).where(
            Payment.merchant_id == merchant.id,
            Payment.status.in_(["captured", "partially_refunded", "refunded"]),
        )
    )
    return {
        "currency": "BDT",
        "available_minor": available,
        "in_settlement_minor": int(pending or 0),
        "lifetime_net_minor": int(lifetime or 0),
    }


@router.get("/me/ledger")
def merchant_ledger(
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
    limit: int = 50,
) -> dict:
    rows = db.execute(
        select(LedgerEntry, LedgerAccount)
        .join(LedgerAccount, LedgerEntry.account_id == LedgerAccount.id)
        .where(
            (LedgerAccount.merchant_id == merchant.id)
            | (LedgerEntry.payment_id.in_(select(Payment.id).where(Payment.merchant_id == merchant.id)))
            | (LedgerEntry.settlement_id.in_(select(Settlement.id).where(Settlement.merchant_id == merchant.id)))
        )
        .order_by(LedgerEntry.created_at.desc())
        .limit(min(limit, 200))
    ).all()
    return {
        "balance_minor": ledger.merchant_balance(db, merchant.id),
        "trial_balance": ledger.trial_balance(db),
        "entries": [
            {
                "id": entry.id,
                "transaction_id": entry.transaction_id,
                "account": account.code,
                "account_name": account.name,
                "direction": entry.direction,
                "amount_minor": entry.amount_minor,
                "description": entry.description,
                "created_at": entry.created_at.isoformat(),
            }
            for entry, account in rows
        ],
    }


@router.get("/me/fee-schedule")
def fee_schedule(merchant: Merchant = Depends(get_current_merchant)) -> dict:
    return {
        "currency": "BDT",
        "methods": [
            {"method": "card", "bps": merchant.card_fee_bps, "label": "Visa / Mastercard"},
            {"method": "card_intl", "bps": merchant.card_intl_fee_bps, "label": "International card"},
            {"method": "mfs_bkash", "bps": merchant.mfs_fee_bps, "label": "bKash"},
            {"method": "mfs_nagad", "bps": merchant.mfs_fee_bps, "label": "Nagad"},
            {"method": "mfs_rocket", "bps": merchant.mfs_fee_bps, "label": "Rocket"},
            {"method": "bank", "bps": merchant.bank_fee_bps, "label": "Internet banking"},
        ],
        "settlement_speed": merchant.settlement_speed,
        "reserve_bps": merchant.reserve_bps,
    }
