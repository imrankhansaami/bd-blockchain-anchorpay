from __future__ import annotations

import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_client_ip, get_current_merchant
from app.errors import NotFoundError
from app.models import Merchant, WebhookDelivery, WebhookEndpoint
from app.schemas import (
    WebhookDeliveryOut,
    WebhookEndpointCreate,
    WebhookEndpointCreated,
    WebhookEndpointOut,
)
from app.services import audit
from app.services import webhooks as webhook_service

router = APIRouter(prefix="/webhooks", tags=["webhooks"])


def _endpoint(db: Session, merchant: Merchant, endpoint_id: str) -> WebhookEndpoint:
    endpoint = db.get(WebhookEndpoint, endpoint_id)
    if endpoint is None or endpoint.merchant_id != merchant.id:
        raise NotFoundError("Webhook endpoint not found")
    return endpoint


@router.get("", response_model=list[WebhookEndpointOut])
def list_endpoints(
    merchant: Merchant = Depends(get_current_merchant), db: Session = Depends(get_db)
) -> list[WebhookEndpointOut]:
    endpoints = db.scalars(
        select(WebhookEndpoint)
        .where(WebhookEndpoint.merchant_id == merchant.id)
        .order_by(WebhookEndpoint.created_at.desc())
    ).all()
    return [WebhookEndpointOut.model_validate(endpoint) for endpoint in endpoints]


@router.post("", response_model=WebhookEndpointCreated, status_code=201)
def create_endpoint(
    payload: WebhookEndpointCreate,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> WebhookEndpointCreated:
    endpoint = WebhookEndpoint(
        merchant_id=merchant.id,
        url=payload.url,
        secret=f"whsec_{secrets.token_urlsafe(32)}",
        events=payload.events,
    )
    db.add(endpoint)
    audit.log(
        db,
        action="webhook.created",
        entity_type="webhook_endpoint",
        entity_id=endpoint.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"url": payload.url, "events": payload.events},
    )
    db.commit()
    db.refresh(endpoint)
    return WebhookEndpointCreated(
        id=endpoint.id,
        url=endpoint.url,
        events=endpoint.events,
        status=endpoint.status,
        created_at=endpoint.created_at,
        secret=endpoint.secret,
    )


@router.delete("/{endpoint_id}")
def delete_endpoint(
    endpoint_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> dict:
    endpoint = _endpoint(db, merchant, endpoint_id)
    endpoint.status = "disabled"
    audit.log(
        db,
        action="webhook.disabled",
        entity_type="webhook_endpoint",
        entity_id=endpoint.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
    )
    db.commit()
    return {"message": "Webhook endpoint disabled"}


@router.post("/{endpoint_id}/test", response_model=WebhookDeliveryOut)
def test_endpoint(
    endpoint_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> WebhookDeliveryOut:
    endpoint = _endpoint(db, merchant, endpoint_id)
    delivery = webhook_service.test_endpoint(db, endpoint)
    return WebhookDeliveryOut.model_validate(delivery)


@router.get("/{endpoint_id}/deliveries", response_model=list[WebhookDeliveryOut])
def list_deliveries(
    endpoint_id: str,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> list[WebhookDeliveryOut]:
    endpoint = _endpoint(db, merchant, endpoint_id)
    deliveries = db.scalars(
        select(WebhookDelivery)
        .where(WebhookDelivery.endpoint_id == endpoint.id)
        .order_by(WebhookDelivery.created_at.desc())
        .limit(50)
    ).all()
    return [WebhookDeliveryOut.model_validate(delivery) for delivery in deliveries]


@router.post("/deliveries/{delivery_id}/replay", response_model=WebhookDeliveryOut)
def replay_delivery(
    delivery_id: str,
    request: Request,
    merchant: Merchant = Depends(get_current_merchant),
    db: Session = Depends(get_db),
) -> WebhookDeliveryOut:
    delivery = db.get(WebhookDelivery, delivery_id)
    if delivery is None:
        raise NotFoundError("Webhook delivery not found")
    endpoint = _endpoint(db, merchant, delivery.endpoint_id)
    delivery.status = "pending"
    delivery.next_retry_at = datetime.now(timezone.utc)
    db.commit()
    delivery = webhook_service.deliver_by_id(db, delivery.id)
    if delivery is None:
        raise NotFoundError("Webhook delivery not found")
    audit.log(
        db,
        action="webhook.replayed",
        entity_type="webhook_delivery",
        entity_id=delivery.id,
        actor_id=merchant.owner_id,
        ip_address=get_client_ip(request),
        metadata={"endpoint_id": endpoint.id},
    )
    db.commit()
    return WebhookDeliveryOut.model_validate(delivery)
