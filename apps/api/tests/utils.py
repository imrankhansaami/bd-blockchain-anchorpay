from __future__ import annotations


def make_payment(client, auth, reference="TEST-001", amount=100_000, **kwargs):
    payload = {
        "reference": reference,
        "amount_minor": amount,
        "description": "Test order",
        "customer_name": "Test Customer",
        "customer_email": "customer@test.dev",
        "customer_phone": "01700000000",
        **kwargs,
    }
    response = client.post("/api/payments", headers=auth, json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def pay_checkout(client, payment, method="card", card="4242424242424242", mfs_number="01700000000"):
    token = payment["checkout_url"].split("/")[-1]
    response = client.post(
        f"/api/checkout/{token}/pay",
        json={
            "method": method,
            "card_number": card,
            "expiry": "12/29",
            "cvv": "123",
            "cardholder_name": "Test Customer",
            "mfs_number": mfs_number,
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def balance(client, auth):
    response = client.get("/api/merchants/me/balance", headers=auth)
    assert response.status_code == 200, response.text
    return response.json()
