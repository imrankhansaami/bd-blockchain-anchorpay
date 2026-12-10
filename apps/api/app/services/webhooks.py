from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.config import settings
from app.enums import WebhookStatus
from app.models import WebhookDelivery, WebhookEndpoint
from app.security import sign_webhook


def enqueue(db: Session, merchant_id: str, event: str, payload: dict) -> list[WebhookDelivery]:
    endpoints = db.scalars(
        select(WebhookEndpoint).where(
            WebhookEndpoint.merchant_id == merchant_id,
            WebhookEndpoint.status == "active",
        )
    ).all()
    deliveries: list[WebhookDelivery] = []
    for endpoint in endpoints:
        events = endpoint.events or []
        if event not in events and "*" not in events:
            continue
        delivery = WebhookDelivery(endpoint_id=endpoint.id, event=event, payload=payload)
        db.add(delivery)
        deliveries.append(delivery)
    return deliveries


def _deliver(db: Session, delivery: WebhookDelivery) -> WebhookDelivery:
    endpoint = db.get(WebhookEndpoint, delivery.endpoint_id)
    if endpoint is None or endpoint.status != "active":
        delivery.status = WebhookStatus.FAILED.value
        delivery.response_body = "Endpoint is missing or disabled"
        db.commit()
        return delivery

    body = json.dumps(delivery.payload, separators=(",", ":"), default=str).encode("utf-8")
    headers = {
        "Content-Type": "application/json",
        "User-Agent": "BDBlockchainAnchorPay-Webhooks/1.0",
        "X-AnchorPay-Event": delivery.event,
        "X-AnchorPay-Delivery": delivery.id,
        "X-AnchorPay-Signature": sign_webhook(endpoint.secret, body),
    }
    delivery.attempts += 1
    try:
        with httpx.Client(timeout=settings.webhook_timeout_seconds) as client:
            response = client.post(endpoint.url, content=body, headers=headers)
        delivery.response_code = response.status_code
        delivery.response_body = response.text[:2000]
        if 200 <= response.status_code < 300:
            delivery.status = WebhookStatus.DELIVERED.value
            delivery.delivered_at = datetime.now(timezone.utc)
            delivery.next_retry_at = None
        else:
            _schedule_retry(delivery)
    except Exception as exc:  # noqa: BLE001
        delivery.response_code = None
        delivery.response_body = str(exc)[:2000]
        _schedule_retry(delivery)
    db.commit()
    db.refresh(delivery)
    return delivery


def _schedule_retry(delivery: WebhookDelivery) -> None:
    if delivery.attempts >= settings.webhook_max_attempts:
        delivery.status = WebhookStatus.FAILED.value
        delivery.next_retry_at = None
        return
    delay = min(30 * (2 ** max(delivery.attempts - 1, 0)), 3600)
    delivery.status = WebhookStatus.PENDING.value
    delivery.next_retry_at = datetime.now(timezone.utc) + timedelta(seconds=delay)


def deliver_by_id(db: Session, delivery_id: str) -> WebhookDelivery | None:
    delivery = db.get(WebhookDelivery, delivery_id)
    if delivery is None:
        return None
    return _deliver(db, delivery)


def process_pending(db: Session, limit: int = 20) -> int:
    now = datetime.now(timezone.utc)
    deliveries = db.scalars(
        select(WebhookDelivery)
        .where(
            WebhookDelivery.status == WebhookStatus.PENDING.value,
            or_(WebhookDelivery.next_retry_at.is_(None), WebhookDelivery.next_retry_at <= now),
        )
        .order_by(WebhookDelivery.created_at)
        .limit(limit)
    ).all()
    for delivery in deliveries:
        _deliver(db, delivery)
    return len(deliveries)


def test_endpoint(db: Session, endpoint: WebhookEndpoint) -> WebhookDelivery:
    delivery = WebhookDelivery(
        endpoint_id=endpoint.id,
        event="webhook.test",
        payload={
            "event": "webhook.test",
            "data": {"message": "BD Blockchain AnchorPay webhook test", "endpoint_id": endpoint.id},
        },
    )
    db.add(delivery)
    db.commit()
    db.refresh(delivery)
    return _deliver(db, delivery)
