from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


# ---------- Auth ----------


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    business_name: str = Field(min_length=2, max_length=200)
    business_type: str = Field(default="marketplace", max_length=60)
    website: str | None = Field(default=None, max_length=255)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(ORMModel):
    id: str
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class StoreOut(ORMModel):
    id: str
    name: str
    domain: str | None = None
    status: str
    brand_color: str
    support_email: str | None = None
    support_phone: str | None = None


class MerchantOut(ORMModel):
    id: str
    legal_name: str
    display_name: str
    slug: str
    country: str
    business_type: str
    website: str | None = None
    status: str
    kyc_status: str
    kyc_hash: str | None = None
    kyc_note: str | None = None
    payout_bank: str | None = None
    payout_account_name: str | None = None
    payout_account_masked: str | None = None
    card_fee_bps: int
    mfs_fee_bps: int
    bank_fee_bps: int
    card_intl_fee_bps: int
    settlement_speed: str
    reserve_bps: int
    created_at: datetime
    stores: list[StoreOut] = Field(default_factory=list)


class ApiKeyOut(ORMModel):
    id: str
    name: str
    prefix: str
    scopes: list[str]
    environment: str
    last_used_at: datetime | None = None
    created_at: datetime
    revoked_at: datetime | None = None


class ApiKeyCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    scopes: list[str] = Field(default_factory=lambda: ["payments:read", "payments:write"])
    environment: Literal["test", "live"] = "test"


class ApiKeyCreated(ApiKeyOut):
    key: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
    merchant: MerchantOut | None = None


class MeResponse(BaseModel):
    user: UserOut
    merchant: MerchantOut | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


class MerchantUpdate(BaseModel):
    display_name: str | None = Field(default=None, max_length=120)
    website: str | None = Field(default=None, max_length=255)
    payout_bank: str | None = Field(default=None, max_length=120)
    payout_account_name: str | None = Field(default=None, max_length=160)
    payout_account: str | None = Field(default=None, max_length=40)
    settlement_speed: Literal["t0", "t1", "t2"] | None = None


class KycSubmit(BaseModel):
    business_type: str = Field(min_length=2, max_length=60)
    payout_bank: str = Field(min_length=2, max_length=120)
    payout_account_name: str = Field(min_length=2, max_length=160)
    payout_account: str = Field(min_length=6, max_length=40)
    documents: list[str] = Field(default_factory=list)


# ---------- Payments ----------


class PaymentCreate(BaseModel):
    reference: str = Field(min_length=2, max_length=120)
    amount_minor: int = Field(gt=0, le=100_000_000)
    currency: Literal["BDT"] = "BDT"
    description: str | None = Field(default=None, max_length=500)
    customer_name: str | None = Field(default=None, max_length=160)
    customer_email: EmailStr | None = None
    customer_phone: str | None = Field(default=None, max_length=40)
    store_id: str | None = None
    success_url: str | None = Field(default=None, max_length=1000)
    cancel_url: str | None = Field(default=None, max_length=1000)
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias=AliasChoices("metadata", "metadata_json"))

    @field_validator("reference")
    @classmethod
    def reference_clean(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("reference cannot be blank")
        return value.strip()


class PaymentEventOut(ORMModel):
    id: str
    type: str
    payload: dict[str, Any]
    created_at: datetime


class RefundOut(ORMModel):
    id: str
    amount_minor: int
    fee_reversed_minor: int
    status: str
    reason: str | None = None
    processed_at: datetime | None = None
    created_at: datetime


class PaymentOut(ORMModel):
    id: str
    reference: str
    description: str | None = None
    amount_minor: int
    fee_minor: int
    net_minor: int
    refunded_minor: int
    fee_refunded_minor: int
    currency: str
    method: str | None = None
    channel: str | None = None
    status: str
    risk_score: int
    risk_flags: list[str] = Field(default_factory=list)
    checkout_url: str | None = None
    success_url: str | None = None
    cancel_url: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias="metadata_json")
    expires_at: datetime
    paid_at: datetime | None = None
    created_at: datetime
    customer_name: str | None = None
    customer_email: str | None = None


class PaymentDetailOut(PaymentOut):
    events: list[PaymentEventOut] = Field(default_factory=list)
    refunds: list[RefundOut] = Field(default_factory=list)


class RefundCreate(BaseModel):
    amount_minor: int | None = Field(default=None, gt=0)
    reason: str | None = Field(default=None, max_length=500)


class CheckoutOut(BaseModel):
    payment_id: str
    reference: str
    description: str | None = None
    amount_minor: int
    currency: str
    status: str
    merchant_name: str
    store_name: str
    brand_color: str
    support_email: str | None = None
    support_phone: str | None = None
    methods: list[dict[str, str]]
    expires_at: datetime
    customer_name: str | None = None


class CheckoutPayRequest(BaseModel):
    method: Literal["card", "card_intl", "mfs_bkash", "mfs_nagad", "mfs_rocket", "bank", "wallet"]
    card_number: str | None = None
    expiry: str | None = None
    cvv: str | None = None
    cardholder_name: str | None = None
    mfs_number: str | None = None
    bank_code: str | None = None
    otp: str | None = None


class CheckoutPayResponse(BaseModel):
    status: str
    payment_id: str
    message: str
    redirect_url: str | None = None
    receipt_id: str | None = None


# ---------- Settlements ----------


class SettlementItemOut(ORMModel):
    id: str
    payment_id: str
    position: int
    gross_minor: int
    fee_minor: int
    net_minor: int
    leaf_hash: str


class SettlementOut(ORMModel):
    id: str
    batch_id: str
    status: str
    speed: str
    currency: str
    gross_minor: int
    fee_minor: int
    refund_minor: int
    net_minor: int
    item_count: int
    period_start: datetime
    period_end: datetime
    bank_reference: str | None = None
    merkle_root: str | None = None
    anchor_tx_hash: str | None = None
    anchor_block: int | None = None
    chain_mode: str | None = None
    anchored_at: datetime | None = None
    paid_at: datetime | None = None
    failure_reason: str | None = None
    created_at: datetime


class SettlementDetailOut(SettlementOut):
    items: list[SettlementItemOut] = Field(default_factory=list)


class SettlementProofOut(BaseModel):
    settlement_id: str
    batch_id: str
    merkle_root: str
    leaf: str
    proof: list[str]
    contract_address: str | None = None
    tx_hash: str | None = None
    block_number: int | None = None
    chain_mode: str
    verified_onchain: bool | None = None
    payment_id: str
    amount_minor: int
    net_minor: int
    currency: str
    anchored_at: datetime | None = None


class SettlementCreateRequest(BaseModel):
    speed: Literal["t0", "t1", "t2"] = "t1"


class AnchorResponse(BaseModel):
    settlement_id: str
    status: str
    chain_mode: str
    tx_hash: str | None = None
    block_number: int | None = None
    merkle_root: str | None = None
    message: str


# ---------- Webhooks ----------


class WebhookEndpointCreate(BaseModel):
    url: str = Field(min_length=8, max_length=1000)
    events: list[str] = Field(
        default_factory=lambda: [
            "payment.captured",
            "payment.refunded",
            "settlement.anchored",
            "escrow.released",
        ]
    )


class WebhookEndpointOut(ORMModel):
    id: str
    url: str
    events: list[str]
    status: str
    created_at: datetime


class WebhookEndpointCreated(WebhookEndpointOut):
    secret: str


class WebhookDeliveryOut(ORMModel):
    id: str
    event: str
    status: str
    attempts: int
    response_code: int | None = None
    response_body: str | None = None
    next_retry_at: datetime | None = None
    delivered_at: datetime | None = None
    created_at: datetime


# ---------- Escrow ----------


class EscrowCreate(BaseModel):
    order_id: str = Field(min_length=2, max_length=120)
    buyer_name: str = Field(min_length=2, max_length=160)
    buyer_email: EmailStr | None = None
    seller_name: str = Field(min_length=2, max_length=160)
    seller_email: EmailStr | None = None
    amount_minor: int = Field(gt=0, le=100_000_000)
    fee_minor: int = Field(default=0, ge=0, le=10_000_000)
    release_after_hours: int = Field(default=72, ge=0, le=720)
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias=AliasChoices("metadata", "metadata_json"))


class DisputeOut(ORMModel):
    id: str
    reason: str
    status: str
    resolution_notes: str | None = None
    created_at: datetime
    resolved_at: datetime | None = None


class EscrowOut(ORMModel):
    id: str
    order_id: str
    onchain_order_id: str
    buyer_name: str
    buyer_email: str | None = None
    seller_name: str
    seller_email: str | None = None
    amount_minor: int
    fee_minor: int
    currency: str
    status: str
    release_after: datetime
    chain_mode: str
    funding_tx_hash: str | None = None
    resolution_tx_hash: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias="metadata_json")
    funded_at: datetime | None = None
    released_at: datetime | None = None
    created_at: datetime


class EscrowDetailOut(EscrowOut):
    disputes: list[DisputeOut] = Field(default_factory=list)


class EscrowAction(BaseModel):
    note: str | None = Field(default=None, max_length=500)


class EscrowResolve(BaseModel):
    release_to_seller: bool
    notes: str | None = Field(default=None, max_length=2000)


class DisputeCreate(BaseModel):
    reason: str = Field(min_length=5, max_length=2000)


# ---------- Payouts / FX ----------


class FxQuoteRequest(BaseModel):
    to_currency: Literal["USD", "AED", "SGD", "EUR"]
    amount_minor: int = Field(gt=0, le=100_000_000)


class FxQuoteOut(ORMModel):
    id: str
    from_currency: str
    to_currency: str
    amount_minor: int
    rate: float
    fee_minor: int
    receive_amount_minor: int
    corridor: str
    expires_at: datetime


class PayoutCreate(BaseModel):
    amount_minor: int = Field(gt=0, le=100_000_000)
    destination_type: Literal["bank", "wallet", "cross_border"] = "cross_border"
    destination_name: str = Field(min_length=2, max_length=160)
    destination_account: str = Field(min_length=4, max_length=60)
    to_currency: Literal["USD", "AED", "SGD", "EUR"] | None = None
    purpose: str = Field(default="supplier_payment", max_length=120)


class PayoutOut(ORMModel):
    id: str
    reference: str
    amount_minor: int
    fee_minor: int
    currency: str
    destination_type: str
    destination_name: str
    destination_masked: str | None = None
    corridor: str | None = None
    fx_rate: float | None = None
    receive_amount_minor: int | None = None
    receive_currency: str | None = None
    status: str
    details: dict[str, Any]
    created_at: datetime
    paid_at: datetime | None = None


# ---------- Dashboard / admin ----------


class SeriesPoint(BaseModel):
    date: str
    volume_minor: int
    fees_minor: int
    payments: int


class ChainStatus(BaseModel):
    mode: str
    healthy: bool
    chain_id: int | None = None
    block_number: int | None = None
    registry_address: str | None = None
    anchored_batches: int | None = None
    message: str


class DashboardOverview(BaseModel):
    currency: str = "BDT"
    volume_minor_30d: int
    net_revenue_minor_30d: int
    payment_count_30d: int
    success_rate: float
    pending_settlement_minor: int
    escrow_locked_minor: int
    anchored_batches: int
    series: list[SeriesPoint]
    recent_payments: list[PaymentOut]
    settlements: list[SettlementOut]
    chain: ChainStatus
    merchant_status: str
    kyc_status: str


class AdminOverview(BaseModel):
    merchants_total: int
    merchants_pending: int
    volume_minor_30d: int
    fees_minor_30d: int
    payments_today: int
    settlements_pending: int
    anchored_batches: int
    chain: ChainStatus
    recent_merchants: list[dict[str, Any]]
    recent_audit: list[dict[str, Any]]


class MerchantAdminOut(ORMModel):
    id: str
    legal_name: str
    display_name: str
    slug: str
    status: str
    kyc_status: str
    business_type: str
    website: str | None = None
    created_at: datetime
    approved_at: datetime | None = None
    owner_email: str | None = None
    volume_minor: int = 0
    fees_minor: int = 0


class MerchantStatusUpdate(BaseModel):
    status: Literal["active", "suspended", "pending"]
    note: str | None = Field(default=None, max_length=500)


class KycReviewRequest(BaseModel):
    kyc_status: Literal["approved", "rejected", "pending"]
    note: str | None = Field(default=None, max_length=500)


class AuditOut(ORMModel):
    id: str
    actor_id: str | None = None
    actor_type: str
    action: str
    entity_type: str
    entity_id: str | None = None
    ip_address: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict, validation_alias="metadata_json")
    created_at: datetime


class Paginated(BaseModel):
    items: list[Any]
    total: int
    page: int
    page_size: int


class StatusComponent(BaseModel):
    name: str
    status: Literal["operational", "degraded", "outage"]
    description: str


class StatusOut(BaseModel):
    status: Literal["operational", "degraded", "outage"]
    updated_at: datetime
    components: list[StatusComponent]
    incidents: list[dict[str, Any]]
