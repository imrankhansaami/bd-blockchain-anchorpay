from __future__ import annotations


def test_admin_overview_and_merchant_management(client, auth, admin_auth, merchant):
    overview = client.get("/api/admin/overview", headers=admin_auth)
    assert overview.status_code == 200, overview.text
    body = overview.json()
    assert body["merchants_total"] >= 1
    assert body["chain"]["mode"] == "simulated"
    assert isinstance(body["recent_merchants"], list)

    merchants = client.get("/api/admin/merchants", headers=admin_auth)
    assert merchants.status_code == 200
    assert merchants.json()[0]["owner_email"] == "owner@test.dev"

    merchant_id = merchant["merchant"]["id"]
    suspended = client.patch(
        f"/api/admin/merchants/{merchant_id}/status",
        headers=admin_auth,
        json={"status": "suspended", "note": "test suspension"},
    )
    assert suspended.status_code == 200
    assert suspended.json()["status"] == "suspended"

    reactivated = client.patch(
        f"/api/admin/merchants/{merchant_id}/status",
        headers=admin_auth,
        json={"status": "active"},
    )
    assert reactivated.status_code == 200
    assert reactivated.json()["status"] == "active"

    reviewed = client.patch(
        f"/api/admin/merchants/{merchant_id}/kyc",
        headers=admin_auth,
        json={"kyc_status": "approved", "note": "docs verified"},
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["kyc_status"] == "approved"


def test_admin_audit_and_trial_balance(client, admin_auth):
    audit = client.get("/api/admin/audit", headers=admin_auth)
    assert audit.status_code == 200
    assert isinstance(audit.json(), list)

    trial = client.get("/api/admin/ledger/trial-balance", headers=admin_auth)
    assert trial.status_code == 200
    assert "items" in trial.json()
    assert trial.json()["debits_minor"] == trial.json()["credits_minor"]

    chain_health = client.get("/api/admin/chain/health", headers=admin_auth)
    assert chain_health.status_code == 200
    assert chain_health.json()["mode"] == "simulated"


def test_non_admin_cannot_access_admin(client, auth):
    response = client.get("/api/admin/overview", headers=auth)
    assert response.status_code == 403
