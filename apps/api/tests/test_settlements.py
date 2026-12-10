from __future__ import annotations

from tests.utils import make_payment, pay_checkout


def test_settlement_batch_proof_and_admin_payout(client, auth, admin_auth):
    payment = make_payment(client, auth, "SET-001", 150_000)
    pay_checkout(client, payment)

    created = client.post("/api/settlements", headers=auth, json={"speed": "t0"})
    assert created.status_code == 201, created.text
    settlement = created.json()
    assert settlement["status"] == "anchored"
    assert settlement["chain_mode"] == "simulated"
    assert settlement["item_count"] == 1
    assert settlement["merkle_root"].startswith("0x")
    assert settlement["anchor_tx_hash"].startswith("0x")

    detail = client.get(f"/api/settlements/{settlement['id']}", headers=auth)
    assert detail.status_code == 200
    assert len(detail.json()["items"]) == 1
    assert detail.json()["items"][0]["payment_id"] == payment["id"]

    proof = client.get(
        f"/api/settlements/{settlement['id']}/proof/{payment['id']}", headers=auth
    )
    assert proof.status_code == 200, proof.text
    body = proof.json()
    assert body["merkle_root"] == settlement["merkle_root"]
    assert body["verified_onchain"] is None
    assert body["chain_mode"] == "simulated"

    no_more = client.post("/api/settlements", headers=auth, json={"speed": "t0"})
    assert no_more.status_code == 400

    paid = client.post(
        f"/api/admin/settlements/{settlement['id']}/paid", headers=admin_auth
    )
    assert paid.status_code == 200, paid.text
    assert paid.json()["status"] == "paid"
    assert paid.json()["bank_reference"].startswith("BANK-")


def test_api_key_can_create_settlement(client, auth, api_key):
    payment = make_payment(client, auth, "SET-API-001", 90_000)
    pay_checkout(client, payment)
    created = client.post(
        "/api/v1/settlements",
        headers={"X-API-Key": api_key},
        json={"speed": "t0"},
    )
    assert created.status_code == 201, created.text
    assert created.json()["status"] == "anchored"
    assert created.json()["item_count"] == 1


def test_admin_can_retry_anchor(client, auth, admin_auth):
    payment = make_payment(client, auth, "SET-002", 80_000)
    pay_checkout(client, payment)
    settlement = client.post("/api/settlements", headers=auth, json={"speed": "t0"}).json()
    retried = client.post(
        f"/api/admin/settlements/{settlement['id']}/anchor", headers=admin_auth
    )
    assert retried.status_code == 200
    assert retried.json()["status"] == "anchored"
