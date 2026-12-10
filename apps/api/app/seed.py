from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone

from eth_utils import keccak, to_hex
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.enums import (
    EscrowStatus,
    KycStatus,
    MerchantStatus,
    PaymentMethod,
    PaymentStatus,
    UserRole,
)
from app.models import (
    ApiKey,
    AuditLog,
    Customer,
    Dispute,
    Escrow,
    Merchant,
    Payment,
    PaymentEvent,
    Refund,
    Store,
    User,
    WebhookEndpoint,
)
from app.security import hash_api_key, hash_password
from app.services import fees, ledger
from app.services import settlements as settlement_service

DEMO_API_KEY = "sk_test_demo_anchorpay_2026"
DEMO_WEBHOOK_SECRET = "whsec_demo_anchorpay_2026"

PRODUCTS = [
    ("Handwoven jamdani saree", "Dhaka Craft", 12_500_00),
    ("Leather wallet", "Nokshi Mart", 2_450_00),
    ("Organic honey 500g", "Nokshi Mart", 850_00),
    ("Ceramic tea set", "Dhaka Craft", 4_200_00),
    ("Cotton panjabi", "Nokshi Mart", 3_200_00),
    ("Jute table runner", "Dhaka Craft", 1_150_00),
    ("Premium gift hamper", "Nokshi Mart", 6_800_00),
    ("Terracotta vase", "Dhaka Craft", 1_900_00),
]

CUSTOMERS = [
    ("Ayesha Rahman", "ayesha@example.com", "01711000001"),
    ("Rahim Uddin", "rahim@example.com", "01711000002"),
    ("Nusrat Jahan", "nusrat@example.com", "01811000003"),
    ("Tanvir Hasan", "tanvir@example.com", "01911000004"),
    ("Farhana Akter", "farhana@example.com", "01611000005"),
    ("Imran Kabir", "imran@example.com", "01511000006"),
    ("Sadia Islam", "sadia@example.com", "01711000007"),
    ("Mahin Chowdhury", "mahin@example.com", "01811000008"),
    ("Rupa Das", "rupa@example.com", "01911000009"),
    ("Shakib Ahmed", "shakib@example.com", "01611000010"),
]


def seed_all(db: Session) -> None:
    if db.scalar(select(User.id).where(User.email == settings.demo_merchant_email)) is not None:
        return

    rng = random.Random(42)
    now = datetime.now(timezone.utc)

    admin = User(
        email=settings.demo_admin_email.lower(),
        password_hash=hash_password(settings.demo_admin_password),
        full_name="BD Blockchain AnchorPay Operations",
        role=UserRole.ADMIN.value,
    )
    merchant_user = User(
        email=settings.demo_merchant_email.lower(),
        password_hash=hash_password(settings.demo_merchant_password),
        full_name="Nusrat Karim",
        role=UserRole.MERCHANT.value,
    )
    auditor = User(
        email="auditor@anchorpay.dev",
        password_hash=hash_password("Auditor123!"),
        full_name="Independent Auditor",
        role=UserRole.AUDITOR.value,
    )
    db.add_all([admin, merchant_user, auditor])
    db.flush()

    merchant = Merchant(
        owner_id=merchant_user.id,
        legal_name="Nokshi Mart Limited",
        display_name="Nokshi Mart",
        slug="nokshi-mart",
        country="BD",
        business_type="marketplace",
        website="https://nokshimart.example",
        status=MerchantStatus.ACTIVE.value,
        kyc_status=KycStatus.APPROVED.value,
        kyc_hash=to_hex(keccak(text="demo-kyc-nokshi-mart-v1")),
        payout_bank="City Bank PLC",
        payout_account_name="Nokshi Mart Limited",
        payout_account_masked="********4821",
        card_fee_bps=220,
        mfs_fee_bps=200,
        bank_fee_bps=200,
        card_intl_fee_bps=350,
        settlement_speed="t1",
        approved_at=now - timedelta(days=62),
        created_at=now - timedelta(days=64),
    )
    db.add(merchant)
    db.flush()

    stores = [
        Store(
            merchant_id=merchant.id,
            name="Nokshi Mart",
            domain="nokshimart.example",
            brand_color="#0f766e",
            support_email="support@nokshimart.example",
            support_phone="+880 1700 000 111",
        ),
        Store(
            merchant_id=merchant.id,
            name="Dhaka Craft",
            domain="dhakacraft.example",
            brand_color="#b45309",
            support_email="hello@dhakacraft.example",
        ),
    ]
    db.add_all(stores)
    db.flush()

    db.add(
        ApiKey(
            merchant_id=merchant.id,
            name="Sandbox integration key",
            prefix=DEMO_API_KEY[:16],
            key_hash=hash_api_key(DEMO_API_KEY),
            scopes=[
                "payments:read",
                "payments:write",
                "settlements:read",
                "settlements:write",
            ],
            environment="test",
        )
    )

    customers: list[Customer] = []
    for name, email, phone in CUSTOMERS:
        customer = Customer(
            merchant_id=merchant.id,
            name=name,
            email=email,
            phone=phone,
        )
        db.add(customer)
        customers.append(customer)
    db.flush()

    methods = [
        PaymentMethod.CARD.value,
        PaymentMethod.MFS_BKASH.value,
        PaymentMethod.MFS_NAGAD.value,
        PaymentMethod.BANK.value,
        PaymentMethod.CARD_INTL.value,
    ]
    payments: list[Payment] = []
    for index in range(72):
        product, store_name, base_amount = PRODUCTS[index % len(PRODUCTS)]
        store = stores[0] if store_name == "Nokshi Mart" else stores[1]
        customer = customers[index % len(customers)]
        method = methods[index % len(methods)]
        amount = base_amount + rng.randint(0, 600) * 100
        created_at = now - timedelta(
            days=rng.randint(0, 29),
            hours=rng.randint(0, 20),
            minutes=rng.randint(0, 59),
        )
        status_roll = index % 10
        if status_roll == 7:
            status = PaymentStatus.FAILED.value
        elif status_roll == 8:
            status = PaymentStatus.PENDING.value
        elif status_roll == 9 and index > 50:
            status = PaymentStatus.CREATED.value
        else:
            status = PaymentStatus.CAPTURED.value
        quote = fees.quote(merchant, amount, method)
        paid_at = None
        if status in (
            PaymentStatus.CAPTURED.value,
            PaymentStatus.REFUNDED.value,
            PaymentStatus.PARTIALLY_REFUNDED.value,
        ):
            paid_at = created_at + timedelta(minutes=rng.randint(1, 18))
        payment = Payment(
            merchant_id=merchant.id,
            store_id=store.id,
            customer_id=customer.id,
            reference=f"ORD-2026-{1000 + index}",
            description=product,
            amount_minor=amount,
            fee_minor=quote["fee_minor"],
            net_minor=quote["net_minor"],
            currency="BDT",
            method=method if status != PaymentStatus.CREATED.value else None,
            channel=payment_channel(method) if status != PaymentStatus.CREATED.value else None,
            status=status,
            checkout_token=f"demo_checkout_{index:03d}_{rng.getrandbits(32):08x}",
            success_url="https://nokshimart.example/order/success",
            cancel_url="https://nokshimart.example/order/cancel",
            metadata_json={"seed": True, "sku": f"SKU-{index:04d}"},
            expires_at=created_at + timedelta(minutes=30),
            created_at=created_at,
            paid_at=paid_at,
        )
        db.add(payment)
        payments.append(payment)

    # A stable, shareable checkout for the landing page and manual demos.
    demo_payment = Payment(
        merchant_id=merchant.id,
        store_id=stores[1].id,
        customer_id=customers[0].id,
        reference="DEMO-1042",
        description="Handwoven jamdani saree",
        amount_minor=480_000,
        fee_minor=10_560,
        net_minor=469_440,
        currency="BDT",
        status=PaymentStatus.CREATED.value,
        checkout_token="demo_checkout_001",
        success_url=None,
        cancel_url=None,
        metadata_json={"demo": True},
        expires_at=now + timedelta(days=7),
        created_at=now,
    )
    db.add(demo_payment)
    db.commit()

    for index, payment in enumerate(payments):
        if payment.status in (PaymentStatus.CAPTURED.value, PaymentStatus.FAILED.value):
            db.add(
                PaymentEvent(
                    payment_id=payment.id,
                    type="payment.captured" if payment.status == PaymentStatus.CAPTURED.value else "payment.failed",
                    payload={"seed": True, "method": payment.method},
                    created_at=payment.paid_at or payment.created_at,
                )
            )
        if payment.status == PaymentStatus.CAPTURED.value:
            ledger.capture_payment(db, payment)
        if index % 17 == 0 and payment.status == PaymentStatus.CAPTURED.value:
            refund_amount = payment.amount_minor if index % 34 == 0 else payment.amount_minor // 2
            fee_reversal = fees.refund_fee_reversal(payment, refund_amount)
            refund = Refund(
                payment_id=payment.id,
                amount_minor=refund_amount,
                fee_reversed_minor=fee_reversal,
                status="succeeded",
                reason="Customer return",
                processed_at=payment.paid_at + timedelta(days=1),
                created_at=payment.paid_at + timedelta(days=1),
            )
            db.add(refund)
            payment.refunded_minor = refund_amount
            payment.fee_refunded_minor = fee_reversal
            payment.status = (
                PaymentStatus.REFUNDED.value
                if refund_amount >= payment.amount_minor
                else PaymentStatus.PARTIALLY_REFUNDED.value
            )
            ledger.refund_payment(db, payment, refund_amount, fee_reversal)
            db.add(
                PaymentEvent(
                    payment_id=payment.id,
                    type="payment.refunded",
                    payload={"seed": True, "amount_minor": refund_amount},
                    created_at=payment.paid_at + timedelta(days=1),
                )
            )
    db.commit()

    # Three realistic settlement windows: older than 2 days, 1-2 days, and today.
    for speed in ("t2", "t1", "t0"):
        try:
            settlement_service.create_settlement(db, merchant, speed)
        except Exception:  # noqa: BLE001
            db.rollback()

    _seed_escrows(db, merchant, stores[0], now)
    db.commit()

    db.add(
        WebhookEndpoint(
            merchant_id=merchant.id,
            url="https://example.com/webhooks/bdblockchainanchorpay",
            secret=DEMO_WEBHOOK_SECRET,
            events=[
                "payment.captured",
                "payment.refunded",
                "settlement.anchored",
                "escrow.released",
            ],
        )
    )

    for action, entity_type, metadata in [
        ("merchant.approved", "merchant", {"note": "KYB verified"}),
        ("api_key.created", "api_key", {"name": "Sandbox integration key"}),
        ("settlement.created", "settlement", {"speed": "t1"}),
        ("escrow.created", "escrow", {"order_id": "ESC-1001"}),
    ]:
        db.add(
            AuditLog(
                actor_id=admin.id,
                actor_type="user",
                action=action,
                entity_type=entity_type,
                entity_id=merchant.id,
                metadata_json={**metadata, "seed": True},
                created_at=now - timedelta(days=1),
            )
        )
    db.commit()

    # Give the demo account a cross-border payout in the queue.
    try:
        from app.services import fx

        fx.create_payout(
            db,
            merchant,
            amount_minor=3_000_00,
            destination_type="cross_border",
            destination_name="Al Noor Trading LLC",
            destination_account="AE070331234567890123456",
            to_currency="AED",
            purpose="supplier_payment",
        )
    except Exception:  # noqa: BLE001
        db.rollback()


def payment_channel(method: str) -> str:
    if method == "card" or method == "card_intl":
        return "card"
    if method.startswith("mfs_"):
        return "mfs"
    if method == "bank":
        return "bank"
    return "wallet"


def _seed_escrows(db: Session, merchant: Merchant, store: Store, now: datetime) -> list[Escrow]:
    escrows: list[Escrow] = []
    definitions = [
        ("ESC-1001", "Ayesha Rahman", "Dhaka Craft", 12_500_00, 250_00, EscrowStatus.FUNDED.value, 48),
        ("ESC-1002", "Rahim Uddin", "Dhaka Craft", 4_200_00, 84_00, EscrowStatus.RELEASED.value, -24),
        ("ESC-1003", "Nusrat Jahan", "Dhaka Craft", 6_800_00, 136_00, EscrowStatus.DISPUTED.value, 12),
        ("ESC-1004", "Tanvir Hasan", "Dhaka Craft", 1_900_00, 38_00, EscrowStatus.REFUNDED.value, -12),
    ]
    for order_id, buyer, seller, amount, fee, status, hours in definitions:
        onchain_id = to_hex(keccak(text=f"{merchant.id}:{order_id}"))
        funded_at = now - timedelta(hours=abs(hours) + 12)
        escrow = Escrow(
            merchant_id=merchant.id,
            order_id=order_id,
            onchain_order_id=onchain_id,
            buyer_name=buyer,
            buyer_email=f"{buyer.split()[0].lower()}@example.com",
            seller_name=seller,
            seller_email="seller@dhakacraft.example",
            amount_minor=amount,
            fee_minor=fee,
            currency="BDT",
            status=status,
            release_after=now + timedelta(hours=hours),
            chain_mode="simulated",
            funding_tx_hash=to_hex(keccak(text=f"fund:{order_id}")),
            metadata_json={"seed": True, "store_id": store.id},
            funded_at=funded_at,
            created_at=funded_at,
        )
        db.add(escrow)
        db.flush()
        ledger.escrow_fund(db, escrow.id, merchant.id, amount, fee)
        if status in (EscrowStatus.RELEASED.value, EscrowStatus.RESOLVED.value):
            ledger.escrow_release(db, escrow.id, merchant.id, amount, fee)
            escrow.released_at = now - timedelta(hours=2)
            escrow.resolution_tx_hash = to_hex(keccak(text=f"release:{order_id}"))
        if status == EscrowStatus.REFUNDED.value:
            ledger.escrow_refund(db, escrow.id, amount, fee)
            escrow.resolution_tx_hash = to_hex(keccak(text=f"refund:{order_id}"))
        if status == EscrowStatus.DISPUTED.value:
            db.add(
                Dispute(
                    escrow_id=escrow.id,
                    reason="The item arrived with a damaged border. Buyer requested a refund.",
                    status="open",
                )
            )
        escrows.append(escrow)
    return escrows
