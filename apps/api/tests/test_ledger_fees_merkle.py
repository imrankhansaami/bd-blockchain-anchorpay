from __future__ import annotations

import pytest

from app.database import SessionLocal
from app.services import fees, ledger
from app.services.merkle import canonical_leaf, merkle_proof, merkle_root, verify_proof


def test_fee_rounding():
    assert fees.calculate_fee(100_000, 220) == 2_200
    assert fees.calculate_fee(999, 250) == 25
    assert fees.calculate_fee(1, 220) == 0
    assert fees.calculate_fee(0, 220) == 0
    with pytest.raises(ValueError):
        fees.calculate_fee(-1, 220)


def test_merkle_proof_roundtrip():
    leaves = [
        canonical_leaf(f"pay_{index}", "merchant", index * 100, 0, index * 100, "BDT")
        for index in range(7)
    ]
    root = merkle_root(leaves)
    for index, leaf in enumerate(leaves):
        proof = merkle_proof(leaves, index)
        assert verify_proof(root, leaf, proof) is True
    assert verify_proof(root, leaves[0], merkle_proof(leaves, 1)) is False
    assert merkle_proof(leaves, 0)


def test_double_entry_balances(client):
    db = SessionLocal()
    try:
        txn = ledger.post(
            db,
            [
                {"account": "test_cash", "direction": "debit", "amount_minor": 10_000},
                {"account": "test_revenue", "direction": "credit", "amount_minor": 10_000},
            ],
            description="balanced test",
        )
        assert txn
        with pytest.raises(ValueError):
            ledger.post(
                db,
                [
                    {"account": "test_cash", "direction": "debit", "amount_minor": 10_000},
                    {"account": "test_revenue", "direction": "credit", "amount_minor": 9_999},
                ],
                description="unbalanced test",
            )
        db.rollback()
    finally:
        db.close()
