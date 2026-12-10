from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

TEST_DB = Path(__file__).parent / "test_anchorpay.db"
if TEST_DB.exists():
    TEST_DB.unlink()

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["SEED_DEMO_DATA"] = "false"
os.environ["AUTO_APPROVE_MERCHANTS"] = "true"
os.environ["CHAIN_MODE"] = "simulated"
os.environ["WEBHOOK_WORKER_ENABLED"] = "false"
os.environ["SECRET_KEY"] = "test-secret-key-for-anchorpay"
os.environ["PUBLIC_WEB_URL"] = "http://testserver"

from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.security import hash_password  # noqa: E402


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def merchant(client):
    response = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Owner",
            "email": "owner@test.dev",
            "password": "Password123!",
            "business_name": "Test Marketplace",
            "business_type": "marketplace",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture()
def auth(merchant):
    return {"Authorization": f"Bearer {merchant['access_token']}"}


@pytest.fixture()
def api_key(client, auth):
    response = client.post(
        "/api/merchants/me/api-keys",
        headers=auth,
        json={
            "name": "Test key",
            "scopes": ["payments:read", "payments:write", "settlements:read", "settlements:write"],
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["key"]


@pytest.fixture()
def admin_auth(client):
    from app.models import User

    db = SessionLocal()
    try:
        db.add(
            User(
                email="admin@test.dev",
                password_hash=hash_password("Admin123!"),
                full_name="Test Admin",
                role="admin",
            )
        )
        db.commit()
    finally:
        db.close()
    response = client.post(
        "/api/auth/login", json={"email": "admin@test.dev", "password": "Admin123!"}
    )
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def make_payment(client, auth, reference="TEST-001", amount=100_000):
    response = client.post(
        "/api/payments",
        headers=auth,
        json={
            "reference": reference,
            "amount_minor": amount,
            "description": "Test order",
            "customer_name": "Test Customer",
            "customer_email": "customer@test.dev",
            "customer_phone": "01700000000",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def pay_checkout(client, payment, method="card", card="4242424242424242"):
    token = payment["checkout_url"].split("/")[-1]
    response = client.post(
        f"/api/checkout/{token}/pay",
        json={
            "method": method,
            "card_number": card,
            "expiry": "12/29",
            "cvv": "123",
            "cardholder_name": "Test Customer",
            "mfs_number": "01700000000",
        },
    )
    return response
