from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    TypeDecorator,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.enums import (
    EscrowStatus,
    KycStatus,
    MerchantStatus,
    PaymentStatus,
    PayoutStatus,
    SettlementSpeed,
    SettlementStatus,
    UserRole,
    WebhookStatus,
)


def new_id() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UTCDateTime(TypeDecorator):
    """Store UTC timestamps and always return timezone-aware values.

    SQLite drops tzinfo on round-trip, while PostgreSQL keeps it. Normalising in
    the type decorator keeps comparisons correct in both environments.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    def process_result_value(self, value: datetime | None, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, onupdate=utcnow, nullable=False)


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    role: Mapped[str] = mapped_column(String(24), default=UserRole.MERCHANT.value, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    merchant: Mapped[Merchant | None] = relationship("Merchant", back_populates="owner", uselist=False)


class Merchant(Base, TimestampMixin):
    __tablename__ = "merchants"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    owner_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    legal_name: Mapped[str] = mapped_column(String(200), nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    country: Mapped[str] = mapped_column(String(2), default="BD", nullable=False)
    business_type: Mapped[str] = mapped_column(String(60), default="marketplace", nullable=False)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(24), default=MerchantStatus.PENDING.value, nullable=False)
    kyc_status: Mapped[str] = mapped_column(String(24), default=KycStatus.NOT_STARTED.value, nullable=False)
    kyc_hash: Mapped[str | None] = mapped_column(String(66), nullable=True)
    kyc_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    payout_bank: Mapped[str | None] = mapped_column(String(120), nullable=True)
    payout_account_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    payout_account_masked: Mapped[str | None] = mapped_column(String(40), nullable=True)
    card_fee_bps: Mapped[int] = mapped_column(Integer, default=220, nullable=False)
    mfs_fee_bps: Mapped[int] = mapped_column(Integer, default=200, nullable=False)
    bank_fee_bps: Mapped[int] = mapped_column(Integer, default=200, nullable=False)
    card_intl_fee_bps: Mapped[int] = mapped_column(Integer, default=350, nullable=False)
    settlement_speed: Mapped[str] = mapped_column(String(8), default=SettlementSpeed.T1.value, nullable=False)
    reserve_bps: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    approved_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    owner: Mapped[User] = relationship("User", back_populates="merchant")
    stores: Mapped[list[Store]] = relationship(
        "Store", back_populates="merchant", cascade="all, delete-orphan", lazy="selectin"
    )
    api_keys: Mapped[list[ApiKey]] = relationship(
        "ApiKey", back_populates="merchant", cascade="all, delete-orphan", lazy="selectin"
    )
    payments: Mapped[list[Payment]] = relationship("Payment", back_populates="merchant")
    settlements: Mapped[list[Settlement]] = relationship("Settlement", back_populates="merchant")
    escrows: Mapped[list[Escrow]] = relationship("Escrow", back_populates="merchant")
    payouts: Mapped[list[Payout]] = relationship("Payout", back_populates="merchant")
    webhook_endpoints: Mapped[list[WebhookEndpoint]] = relationship(
        "WebhookEndpoint", back_populates="merchant", cascade="all, delete-orphan"
    )


class Store(Base, TimestampMixin):
    __tablename__ = "stores"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    domain: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[str] = mapped_column(String(24), default="active", nullable=False)
    brand_color: Mapped[str] = mapped_column(String(16), default="#0f766e", nullable=False)
    support_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    support_phone: Mapped[str | None] = mapped_column(String(40), nullable=True)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="stores")
    payments: Mapped[list[Payment]] = relationship("Payment", back_populates="store")


class ApiKey(Base, TimestampMixin):
    __tablename__ = "api_keys"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    prefix: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    key_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    scopes: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    environment: Mapped[str] = mapped_column(String(12), default="test", nullable=False)
    last_used_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    revoked_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="api_keys")


class Customer(Base, TimestampMixin):
    __tablename__ = "customers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)

    payments: Mapped[list[Payment]] = relationship("Payment", back_populates="customer")


class Payment(Base, TimestampMixin):
    __tablename__ = "payments"
    __table_args__ = (
        UniqueConstraint("merchant_id", "reference", name="uq_payment_merchant_reference"),
        Index("ix_payments_merchant_created", "merchant_id", "created_at"),
        Index("ix_payments_status", "status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    store_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("stores.id", ondelete="SET NULL"), nullable=True
    )
    customer_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("customers.id", ondelete="SET NULL"), nullable=True
    )
    reference: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    net_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    refunded_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    fee_refunded_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    method: Mapped[str | None] = mapped_column(String(24), nullable=True)
    channel: Mapped[str | None] = mapped_column(String(16), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default=PaymentStatus.CREATED.value, nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    risk_flags: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    checkout_token: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    success_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    cancel_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict, nullable=False)
    idempotency_key: Mapped[str | None] = mapped_column(String(120), nullable=True)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    paid_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    settlement_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("settlements.id", ondelete="SET NULL"), nullable=True
    )

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="payments")
    store: Mapped[Store | None] = relationship("Store", back_populates="payments")
    customer: Mapped[Customer | None] = relationship("Customer", back_populates="payments")
    events: Mapped[list[PaymentEvent]] = relationship(
        "PaymentEvent",
        back_populates="payment",
        cascade="all, delete-orphan",
        order_by="PaymentEvent.created_at",
    )
    refunds: Mapped[list[Refund]] = relationship("Refund", back_populates="payment", cascade="all, delete-orphan")
    settlement_item: Mapped[SettlementItem | None] = relationship(
        "SettlementItem", back_populates="payment", uselist=False
    )


class PaymentEvent(Base):
    __tablename__ = "payment_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    payment_id: Mapped[str] = mapped_column(String(36), ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    type: Mapped[str] = mapped_column(String(60), nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)

    payment: Mapped[Payment] = relationship("Payment", back_populates="events")


class Refund(Base, TimestampMixin):
    __tablename__ = "refunds"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    payment_id: Mapped[str] = mapped_column(String(36), ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_reversed_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="succeeded", nullable=False)
    reason: Mapped[str | None] = mapped_column(String(500), nullable=True)
    processed_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    payment: Mapped[Payment] = relationship("Payment", back_populates="refunds")


class Settlement(Base, TimestampMixin):
    __tablename__ = "settlements"
    __table_args__ = (Index("ix_settlements_merchant_created", "merchant_id", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    batch_id: Mapped[str] = mapped_column(String(66), unique=True, index=True, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default=SettlementStatus.PENDING.value, nullable=False)
    speed: Mapped[str] = mapped_column(String(8), default=SettlementSpeed.T1.value, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    gross_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    refund_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    net_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    item_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    period_start: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    period_end: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    bank_reference: Mapped[str | None] = mapped_column(String(120), nullable=True)
    merkle_root: Mapped[str | None] = mapped_column(String(66), nullable=True)
    anchor_tx_hash: Mapped[str | None] = mapped_column(String(66), nullable=True)
    anchor_block: Mapped[int | None] = mapped_column(Integer, nullable=True)
    chain_mode: Mapped[str | None] = mapped_column(String(16), nullable=True)
    anchor_metadata: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    anchored_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="settlements")
    items: Mapped[list[SettlementItem]] = relationship(
        "SettlementItem", back_populates="settlement", cascade="all, delete-orphan"
    )


class SettlementItem(Base):
    __tablename__ = "settlement_items"
    __table_args__ = (UniqueConstraint("settlement_id", "payment_id", name="uq_settlement_payment"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    settlement_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("settlements.id", ondelete="CASCADE"), nullable=False
    )
    payment_id: Mapped[str] = mapped_column(String(36), ForeignKey("payments.id", ondelete="CASCADE"), nullable=False)
    position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    gross_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    net_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    leaf_hash: Mapped[str] = mapped_column(String(66), nullable=False)

    settlement: Mapped[Settlement] = relationship("Settlement", back_populates="items")
    payment: Mapped[Payment] = relationship("Payment", back_populates="settlement_item")


class LedgerAccount(Base, TimestampMixin):
    __tablename__ = "ledger_accounts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(90), unique=True, index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    type: Mapped[str] = mapped_column(String(20), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    merchant_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("merchants.id", ondelete="SET NULL"), nullable=True
    )


class LedgerEntry(Base):
    __tablename__ = "ledger_entries"
    __table_args__ = (
        Index("ix_ledger_transaction", "transaction_id"),
        Index("ix_ledger_account_created", "account_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    transaction_id: Mapped[str] = mapped_column(String(36), nullable=False)
    account_id: Mapped[str] = mapped_column(String(36), ForeignKey("ledger_accounts.id"), nullable=False)
    direction: Mapped[str] = mapped_column(String(8), nullable=False)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    payment_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    settlement_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    escrow_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    payout_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)


class WebhookEndpoint(Base, TimestampMixin):
    __tablename__ = "webhook_endpoints"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    url: Mapped[str] = mapped_column(String(1000), nullable=False)
    secret: Mapped[str] = mapped_column(String(120), nullable=False)
    events: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default="active", nullable=False)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="webhook_endpoints")
    deliveries: Mapped[list[WebhookDelivery]] = relationship(
        "WebhookDelivery", back_populates="endpoint", cascade="all, delete-orphan"
    )


class WebhookDelivery(Base):
    __tablename__ = "webhook_deliveries"
    __table_args__ = (Index("ix_webhook_delivery_status", "status", "next_retry_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    endpoint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("webhook_endpoints.id", ondelete="CASCADE"), nullable=False
    )
    event: Mapped[str] = mapped_column(String(80), nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    status: Mapped[str] = mapped_column(String(16), default=WebhookStatus.PENDING.value, nullable=False)
    attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    response_code: Mapped[int | None] = mapped_column(Integer, nullable=True)
    response_body: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_retry_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    delivered_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)

    endpoint: Mapped[WebhookEndpoint] = relationship("WebhookEndpoint", back_populates="deliveries")


class Escrow(Base, TimestampMixin):
    __tablename__ = "escrows"
    __table_args__ = (
        UniqueConstraint("merchant_id", "order_id", name="uq_escrow_merchant_order"),
        Index("ix_escrows_merchant_created", "merchant_id", "created_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    order_id: Mapped[str] = mapped_column(String(120), nullable=False)
    onchain_order_id: Mapped[str] = mapped_column(String(66), unique=True, nullable=False)
    buyer_name: Mapped[str] = mapped_column(String(160), nullable=False)
    buyer_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    seller_name: Mapped[str] = mapped_column(String(160), nullable=False)
    seller_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    status: Mapped[str] = mapped_column(String(20), default=EscrowStatus.CREATED.value, nullable=False)
    release_after: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    chain_mode: Mapped[str] = mapped_column(String(16), default="simulated", nullable=False)
    funding_tx_hash: Mapped[str | None] = mapped_column(String(66), nullable=True)
    resolution_tx_hash: Mapped[str | None] = mapped_column(String(66), nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict, nullable=False)
    funded_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)
    released_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="escrows")
    disputes: Mapped[list[Dispute]] = relationship("Dispute", back_populates="escrow", cascade="all, delete-orphan")


class Dispute(Base, TimestampMixin):
    __tablename__ = "disputes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    escrow_id: Mapped[str] = mapped_column(String(36), ForeignKey("escrows.id", ondelete="CASCADE"), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="open", nullable=False)
    resolution_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    escrow: Mapped[Escrow] = relationship("Escrow", back_populates="disputes")


class Payout(Base, TimestampMixin):
    __tablename__ = "payouts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    reference: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    destination_type: Mapped[str] = mapped_column(String(24), default="bank", nullable=False)
    destination_name: Mapped[str] = mapped_column(String(160), nullable=False)
    destination_masked: Mapped[str | None] = mapped_column(String(60), nullable=True)
    corridor: Mapped[str | None] = mapped_column(String(20), nullable=True)
    fx_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    receive_amount_minor: Mapped[int | None] = mapped_column(Integer, nullable=True)
    receive_currency: Mapped[str | None] = mapped_column(String(3), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default=PayoutStatus.PENDING.value, nullable=False)
    details: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    paid_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    merchant: Mapped[Merchant] = relationship("Merchant", back_populates="payouts")


class FxQuote(Base):
    __tablename__ = "fx_quotes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    from_currency: Mapped[str] = mapped_column(String(3), default="BDT", nullable=False)
    to_currency: Mapped[str] = mapped_column(String(3), nullable=False)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    rate: Mapped[float] = mapped_column(Float, nullable=False)
    fee_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    receive_amount_minor: Mapped[int] = mapped_column(Integer, nullable=False)
    corridor: Mapped[str] = mapped_column(String(20), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_created", "created_at"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    actor_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    actor_type: Mapped[str] = mapped_column(String(20), default="user", nullable=False)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(40), nullable=False)
    entity_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(60), nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)


class IdempotencyRecord(Base):
    __tablename__ = "idempotency_records"
    __table_args__ = (UniqueConstraint("merchant_id", "key", name="uq_idempotency_merchant_key"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    merchant_id: Mapped[str] = mapped_column(String(36), ForeignKey("merchants.id", ondelete="CASCADE"), nullable=False)
    key: Mapped[str] = mapped_column(String(120), nullable=False)
    request_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    response_code: Mapped[int] = mapped_column(Integer, nullable=False)
    response_body: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, nullable=False)
