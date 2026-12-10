from __future__ import annotations

from app.security import sign_webhook, verify_webhook_signature


def test_webhook_signature_roundtrip():
    body = b'{"event":"payment.captured"}'
    signature = sign_webhook("whsec_test", body)
    assert signature.startswith("sha256=")
    assert verify_webhook_signature("whsec_test", body, signature) is True
    assert verify_webhook_signature("whsec_test", body + b"x", signature) is False
    assert verify_webhook_signature("whsec_test", body, None) is False


def test_webhook_endpoint_create_and_test(client, auth):
    created = client.post(
        "/api/webhooks",
        headers=auth,
        json={"url": "http://127.0.0.1:1/hook", "events": ["payment.captured"]},
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["secret"].startswith("whsec_")
    assert body["status"] == "active"

    listed = client.get("/api/webhooks", headers=auth)
    assert listed.status_code == 200
    assert "secret" not in listed.json()[0]

    tested = client.post(f"/api/webhooks/{body['id']}/test", headers=auth)
    assert tested.status_code == 200, tested.text
    delivery = tested.json()
    assert delivery["attempts"] == 1
    assert delivery["status"] in {"pending", "failed"}

    deliveries = client.get(f"/api/webhooks/{body['id']}/deliveries", headers=auth)
    assert deliveries.status_code == 200
    assert len(deliveries.json()) == 1
