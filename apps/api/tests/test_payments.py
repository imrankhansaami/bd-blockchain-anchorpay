from __future__ import annotations

from tests.utils import balance, make_payment, pay_checkout


def test_card_payment_capture_and_full_refund(client, auth):
    payment = make_payment(client, auth, "PAY-001", 100_000)
    assert payment["status"] == "created"
    assert payment["fee_minor"] == 2_200

    checkout = client.get(f"/api/checkout/{payment['checkout_url'].split('/')[-1]}")
    assert checkout.status_code == 200
    assert checkout.json()["merchant_name"] == "Test Marketplace"
    assert len(checkout.json()["methods"]) == 5

    paid = pay_checkout(client, payment)
    assert paid["status"] == "captured"

    detail = client.get(f"/api/payments/{payment['id']}", headers=auth).json()
    assert detail["status"] == "captured"
    assert detail["method"] == "card"
    assert detail["fee_minor"] == 2_200
    assert detail["net_minor"] == 97_800
    assert detail["events"][-1]["type"] == "payment.captured"
    assert balance(client, auth)["available_minor"] == 97_800

    refund = client.post(
        f"/api/payments/{payment['id']}/refund",
        headers=auth,
        json={"reason": "customer return"},
    )
    assert refund.status_code == 200, refund.text
    assert refund.json()["amount_minor"] == 100_000
    assert refund.json()["fee_reversed_minor"] == 2_200

    refunded = client.get(f"/api/payments/{payment['id']}", headers=auth).json()
    assert refunded["status"] == "refunded"
    assert refunded["refunded_minor"] == 100_000
    assert refunded["fee_refunded_minor"] == 2_200
    assert balance(client, auth)["available_minor"] == 0


def test_declined_card_and_pending_wallet(client, auth):
    declined = make_payment(client, auth, "PAY-002", 50_000)
    outcome = pay_checkout(client, declined, card="4000000000000002")
    assert outcome["status"] == "failed"
    failed = client.get(f"/api/payments/{declined['id']}", headers=auth).json()
    assert failed["status"] == "failed"

    pending = make_payment(client, auth, "PAY-003", 60_000)
    outcome = pay_checkout(client, pending, method="mfs_nagad", mfs_number="01800000000")
    assert outcome["status"] == "pending"
    pending_detail = client.get(f"/api/payments/{pending['id']}", headers=auth).json()
    assert pending_detail["status"] == "pending"

    captured = client.post(f"/api/payments/{pending['id']}/capture", headers=auth)
    assert captured.status_code == 200
    assert captured.json()["status"] == "captured"
    assert captured.json()["fee_minor"] == 1_200


def test_idempotent_api_payment_and_scope(client, auth, api_key):
    headers = {"X-API-Key": api_key, "Idempotency-Key": "idem-001"}
    payload = {
        "reference": "API-001",
        "amount_minor": 250_000,
        "description": "API order",
        "customer_name": "API Customer",
    }
    first = client.post("/api/v1/payments", headers=headers, json=payload)
    assert first.status_code == 201, first.text
    second = client.post("/api/v1/payments", headers=headers, json=payload)
    assert second.status_code == 201
    assert first.json()["id"] == second.json()["id"]

    changed = client.post(
        "/api/v1/payments",
        headers=headers,
        json={**payload, "amount_minor": 260_000},
    )
    assert changed.status_code == 409
    assert changed.json()["code"] == "conflict"

    read_only = client.post(
        "/api/merchants/me/api-keys",
        headers=auth,
        json={"name": "read only", "scopes": ["payments:read"]},
    ).json()["key"]
    denied = client.post(
        "/api/v1/payments",
        headers={"X-API-Key": read_only},
        json={**payload, "reference": "API-002"},
    )
    assert denied.status_code == 403
    assert "scope" in denied.json()["detail"]


def test_payment_link_flow(client, auth):
    link = client.post(
        "/api/payment-links",
        headers=auth,
        json={"reference": "ignored", "amount_minor": 99_000, "description": "Link order"},
    )
    assert link.status_code == 201, link.text
    body = link.json()
    assert body["reference"].startswith("LINK-")
    assert "/checkout/" in body["checkout_url"]

    listing = client.get("/api/payment-links", headers=auth)
    assert listing.status_code == 200
    assert listing.json()["total"] == 1

    cancelled = client.delete(f"/api/payment-links/{body['id']}", headers=auth)
    assert cancelled.status_code == 200
    assert client.get(f"/api/payments/{body['id']}", headers=auth).json()["status"] == "cancelled"
