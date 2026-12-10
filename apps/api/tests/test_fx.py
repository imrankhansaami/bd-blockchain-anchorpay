from __future__ import annotations

from tests.utils import balance, make_payment, pay_checkout


def test_fx_quote_and_cross_border_payout(client, auth):
    payment = make_payment(client, auth, "FX-001", 1_000_000)
    pay_checkout(client, payment)
    assert balance(client, auth)["available_minor"] == 978_000

    quote = client.post(
        "/api/fx/quotes",
        headers=auth,
        json={"to_currency": "USD", "amount_minor": 1_000_000},
    )
    assert quote.status_code == 200, quote.text
    body = quote.json()
    assert body["fee_minor"] == 50_000
    assert body["rate"] == 122.5
    assert body["receive_amount_minor"] == 775_510
    assert body["corridor"] == "BD-US"

    payout = client.post(
        "/api/payouts",
        headers=auth,
        json={
            "amount_minor": 500_000,
            "destination_type": "cross_border",
            "destination_name": "US Supplier",
            "destination_account": "US1234567890",
            "to_currency": "USD",
            "purpose": "supplier_payment",
        },
    )
    assert payout.status_code == 201, payout.text
    payout_body = payout.json()
    assert payout_body["status"] == "pending"
    assert payout_body["fee_minor"] == 50_000
    assert payout_body["receive_amount_minor"] == 367_346
    assert payout_body["destination_masked"] == "****7890"
    assert balance(client, auth)["available_minor"] == 478_000


def test_payout_rejects_insufficient_balance(client, auth):
    response = client.post(
        "/api/payouts",
        headers=auth,
        json={
            "amount_minor": 100_000,
            "destination_type": "cross_border",
            "destination_name": "US Supplier",
            "destination_account": "US1234567890",
            "to_currency": "USD",
        },
    )
    assert response.status_code == 422
    assert response.json()["code"] == "insufficient_balance"


def test_fx_corridors_are_public_to_merchant(client, auth):
    response = client.get("/api/fx/corridors", headers=auth)
    assert response.status_code == 200
    currencies = {item["currency"] for item in response.json()["corridors"]}
    assert {"USD", "AED", "SGD", "EUR"} <= currencies
