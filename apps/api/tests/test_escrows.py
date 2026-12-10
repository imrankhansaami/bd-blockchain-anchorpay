from __future__ import annotations

from tests.utils import balance, make_payment, pay_checkout


def create_escrow(client, auth, order="ESC-001", amount=50_000, fee=1_000, hours=0):
    response = client.post(
        "/api/escrows",
        headers=auth,
        json={
            "order_id": order,
            "buyer_name": "Buyer One",
            "buyer_email": "buyer@test.dev",
            "seller_name": "Seller One",
            "seller_email": "seller@test.dev",
            "amount_minor": amount,
            "fee_minor": fee,
            "release_after_hours": hours,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_escrow_release_moves_funds_to_merchant(client, auth):
    escrow = create_escrow(client, auth)
    assert escrow["status"] == "funded"
    assert escrow["chain_mode"] == "simulated"

    released = client.post(f"/api/escrows/{escrow['id']}/release", headers=auth)
    assert released.status_code == 200, released.text
    assert released.json()["status"] == "released"
    assert balance(client, auth)["available_minor"] == 50_000


def test_escrow_dispute_and_admin_resolution(client, auth, admin_auth):
    escrow = create_escrow(client, auth, order="ESC-002", amount=70_000, fee=1_400)
    disputed = client.post(
        f"/api/escrows/{escrow['id']}/dispute",
        headers=auth,
        json={"reason": "Item not as described"},
    )
    assert disputed.status_code == 200, disputed.text
    assert disputed.json()["status"] == "open"

    detail = client.get(f"/api/escrows/{escrow['id']}", headers=auth)
    assert detail.json()["status"] == "disputed"
    assert detail.json()["disputes"][0]["status"] == "open"

    resolved = client.post(
        f"/api/escrows/{escrow['id']}/resolve",
        headers=admin_auth,
        json={"release_to_seller": True, "notes": "Seller provided delivery proof"},
    )
    assert resolved.status_code == 200, resolved.text
    assert resolved.json()["status"] == "resolved"
    detail = client.get(f"/api/escrows/{escrow['id']}", headers=auth).json()
    assert detail["disputes"][0]["status"] == "resolved_release"
    assert balance(client, auth)["available_minor"] == 70_000


def test_escrow_refund_and_duplicate(client, auth):
    escrow = create_escrow(client, auth, order="ESC-003", amount=30_000, fee=600)
    refunded = client.post(f"/api/escrows/{escrow['id']}/refund", headers=auth, json={})
    assert refunded.status_code == 200
    assert refunded.json()["status"] == "refunded"

    duplicate = client.post(
        "/api/escrows",
        headers=auth,
        json={
            "order_id": "ESC-003",
            "buyer_name": "Buyer One",
            "seller_name": "Seller One",
            "amount_minor": 30_000,
            "fee_minor": 600,
            "release_after_hours": 0,
        },
    )
    assert duplicate.status_code == 409
