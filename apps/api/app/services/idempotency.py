from __future__ import annotations

import hashlib
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import IdempotencyRecord


def fingerprint(payload: dict) -> str:
    body = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str)
    return hashlib.sha256(body.encode("utf-8")).hexdigest()


def lookup(db: Session, merchant_id: str, key: str) -> IdempotencyRecord | None:
    return db.scalar(
        select(IdempotencyRecord).where(
            IdempotencyRecord.merchant_id == merchant_id,
            IdempotencyRecord.key == key,
        )
    )


def save(
    db: Session,
    *,
    merchant_id: str,
    key: str,
    request_hash: str,
    response_code: int,
    response_body: dict,
) -> IdempotencyRecord:
    record = IdempotencyRecord(
        merchant_id=merchant_id,
        key=key,
        request_hash=request_hash,
        response_code=response_code,
        response_body=response_body,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
