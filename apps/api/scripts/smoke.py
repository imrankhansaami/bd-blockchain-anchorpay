"""End-to-end smoke test against the running FastAPI app (in-process)."""

from __future__ import annotations

import json

from fastapi.testclient import TestClient

from app.main import app


def show(label: str, response) -> dict:
    try:
        body = response.json()
    except Exception:
        body = response.text
    print(f"{label}: {response.status_code}")
    if response.status_code >= 400:
        print(json.dumps(body, indent=2)[:1200])
    return body


with TestClient(app) as client:
    login = client.post(
        "/api/auth/login",
        json={"email": "merchant@anchorpay.dev", "password": "Merchant123!"},
    )
    auth = show("merchant login", login)
    token = auth["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    show("dashboard", client.get("/api/dashboard/overview", headers=headers))
    payments = show("payments list", client.get("/api/payments?page_size=3", headers=headers))
    print(" payments total:", payments["total"])

    created = show(
        "create payment",
        client.post(
            "/api/payments",
            headers=headers,
            json={
                "reference": "SMOKE-001",
                "amount_minor": 150000,
                "description": "Smoke test order",
                "customer_name": "Test Customer",
                "customer_email": "test@example.com",
                "customer_phone": "01700000000",
            },
        ),
    )
    checkout = show("checkout view", client.get(f"/api/checkout/{created['checkout_url'].split('/')[-1]}"))
    pay = show(
        "checkout pay",
        client.post(
            f"/api/checkout/{created['checkout_url'].split('/')[-1]}/pay",
            json={
                "method": "card",
                "card_number": "4242424242424242",
                "expiry": "12/29",
                "cvv": "123",
                "cardholder_name": "Test Customer",
            },
        ),
    )
    print(" payment status:", pay.get("status"))

    settlement = show(
        "create settlement",
        client.post("/api/settlements", headers=headers, json={"speed": "t0"}),
    )
    if settlement.get("id"):
        detail = show(
            "settlement detail",
            client.get(f"/api/settlements/{settlement['id']}", headers=headers),
        )
        if detail.get("items"):
            payment_id = detail["items"][0]["payment_id"]
            show(
                "settlement proof",
                client.get(f"/api/settlements/{settlement['id']}/proof/{payment_id}", headers=headers),
            )

    refund = show(
        "refund",
        client.post(
            f"/api/payments/{created['id']}/refund",
            headers=headers,
            json={"reason": "smoke test"},
        ),
    )
    print(" refund:", refund.get("amount_minor"))

    link = show(
        "create payment link",
        client.post(
            "/api/payment-links",
            headers=headers,
            json={
                "reference": "ignored",
                "amount_minor": 99000,
                "description": "Payment link smoke test",
            },
        ),
    )
    print(" link:", link.get("checkout_url"))

    escrow = show(
        "create escrow",
        client.post(
            "/api/escrows",
            headers=headers,
            json={
                "order_id": "SMOKE-ESC-001",
                "buyer_name": "Test Buyer",
                "buyer_email": "buyer@example.com",
                "seller_name": "Test Seller",
                "seller_email": "seller@example.com",
                "amount_minor": 500000,
                "fee_minor": 10000,
                "release_after_hours": 0,
            },
        ),
    )
    if escrow.get("id"):
        show("release escrow", client.post(f"/api/escrows/{escrow['id']}/release", headers=headers))

    quote = show(
        "fx quote",
        client.post(
            "/api/fx/quotes",
            headers=headers,
            json={"to_currency": "USD", "amount_minor": 1000000},
        ),
    )
    print(" quote:", quote)
    show(
        "payout",
        client.post(
            "/api/payouts",
            headers=headers,
            json={
                "amount_minor": 500000,
                "destination_type": "cross_border",
                "destination_name": "Smoke Supplier",
                "destination_account": "US1234567890",
                "to_currency": "USD",
                "purpose": "supplier_payment",
            },
        ),
    )

    api_key = "sk_test_demo_anchorpay_2026"
    api_headers = {"X-API-Key": api_key, "Idempotency-Key": "smoke-idem-1"}
    api_created = show(
        "api v1 payment",
        client.post(
            "/api/v1/payments",
            headers=api_headers,
            json={
                "reference": "API-SMOKE-001",
                "amount_minor": 250000,
                "description": "API smoke",
                "customer_name": "API Customer",
            },
        ),
    )
    api_created_2 = show(
        "api v1 idempotent replay",
        client.post(
            "/api/v1/payments",
            headers=api_headers,
            json={
                "reference": "API-SMOKE-001",
                "amount_minor": 250000,
                "description": "API smoke",
                "customer_name": "API Customer",
            },
        ),
    )
    print(" same id:", api_created.get("id") == api_created_2.get("id"))

    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@anchorpay.dev", "password": "Admin123!"},
    )
    admin_token = show("admin login", admin_login)["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    show("admin overview", client.get("/api/admin/overview", headers=admin_headers))
    show("admin merchants", client.get("/api/admin/merchants", headers=admin_headers))
    show("admin trial balance", client.get("/api/admin/ledger/trial-balance", headers=admin_headers))
