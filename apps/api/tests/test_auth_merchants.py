from __future__ import annotations


def test_register_login_and_me(client):
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Amina Rahman",
            "email": "amina@test.dev",
            "password": "Password123!",
            "business_name": "Amina Store",
            "business_type": "ecommerce",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["merchant"]["status"] == "active"
    assert body["merchant"]["kyc_status"] == "approved"
    assert body["merchant"]["stores"][0]["name"] == "Amina Store Store"

    duplicate = client.post(
        "/api/auth/register",
        json={
            "full_name": "Amina Rahman",
            "email": "amina@test.dev",
            "password": "Password123!",
            "business_name": "Amina Store",
        },
    )
    assert duplicate.status_code == 409

    login = client.post(
        "/api/auth/login", json={"email": "amina@test.dev", "password": "Password123!"}
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "amina@test.dev"

    bad = client.post(
        "/api/auth/login", json={"email": "amina@test.dev", "password": "wrong-password"}
    )
    assert bad.status_code == 401

    assert client.get("/api/auth/me").status_code == 401


def test_api_key_lifecycle(client, auth):
    created = client.post(
        "/api/merchants/me/api-keys",
        headers=auth,
        json={"name": "Server key", "scopes": ["payments:read"]},
    )
    assert created.status_code == 201
    body = created.json()
    assert body["key"].startswith("sk_test_")
    assert body["prefix"] == body["key"][:16]

    listed = client.get("/api/merchants/me/api-keys", headers=auth)
    assert listed.status_code == 200
    assert "key" not in listed.json()[0]

    revoked = client.delete(f"/api/merchants/me/api-keys/{body['id']}", headers=auth)
    assert revoked.status_code == 200
    assert client.get("/api/merchants/me/api-keys", headers=auth).json()[0]["revoked_at"]


def test_merchant_profile_and_kyc(client, auth):
    response = client.patch(
        "/api/merchants/me",
        headers=auth,
        json={
            "display_name": "Updated Store",
            "payout_bank": "City Bank",
            "payout_account_name": "Test Marketplace",
            "payout_account": "1234567890123",
        },
    )
    assert response.status_code == 200
    assert response.json()["display_name"] == "Updated Store"
    assert response.json()["payout_account_masked"].endswith("0123")

    kyc = client.post(
        "/api/merchants/me/kyc",
        headers=auth,
        json={
            "business_type": "marketplace",
            "payout_bank": "City Bank",
            "payout_account_name": "Test Marketplace",
            "payout_account": "1234567890123",
            "documents": ["trade_license.pdf", "tin.pdf"],
        },
    )
    assert kyc.status_code == 200
    assert kyc.json()["kyc_status"] == "approved"
    assert kyc.json()["kyc_hash"].startswith("0x")
