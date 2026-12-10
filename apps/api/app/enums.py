from __future__ import annotations

from enum import Enum


class UserRole(str, Enum):
    ADMIN = "admin"
    OPS = "ops"
    MERCHANT = "merchant"
    AUDITOR = "auditor"


class MerchantStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    SUSPENDED = "suspended"


class KycStatus(str, Enum):
    NOT_STARTED = "not_started"
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class PaymentStatus(str, Enum):
    CREATED = "created"
    PENDING = "pending"
    AUTHORIZED = "authorized"
    CAPTURED = "captured"
    FAILED = "failed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"
    PARTIALLY_REFUNDED = "partially_refunded"
    EXPIRED = "expired"


class PaymentMethod(str, Enum):
    CARD = "card"
    CARD_INTL = "card_intl"
    MFS_BKASH = "mfs_bkash"
    MFS_NAGAD = "mfs_nagad"
    MFS_ROCKET = "mfs_rocket"
    BANK = "bank"
    WALLET = "wallet"


class PaymentChannel(str, Enum):
    CARD = "card"
    MFS = "mfs"
    BANK = "bank"
    WALLET = "wallet"


class SettlementStatus(str, Enum):
    PENDING = "pending"
    ANCHORED = "anchored"
    PAID = "paid"
    FAILED = "failed"


class SettlementSpeed(str, Enum):
    T0 = "t0"
    T1 = "t1"
    T2 = "t2"


class EscrowStatus(str, Enum):
    CREATED = "created"
    FUNDED = "funded"
    RELEASED = "released"
    REFUNDED = "refunded"
    DISPUTED = "disputed"
    RESOLVED = "resolved"


class PayoutStatus(str, Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    PAID = "paid"
    FAILED = "failed"


class WebhookStatus(str, Enum):
    PENDING = "pending"
    DELIVERED = "delivered"
    FAILED = "failed"


class LedgerDirection(str, Enum):
    DEBIT = "debit"
    CREDIT = "credit"


class LedgerAccountType(str, Enum):
    ASSET = "asset"
    LIABILITY = "liability"
    REVENUE = "revenue"
    EXPENSE = "expense"
    EQUITY = "equity"


METHOD_LABELS: dict[str, str] = {
    PaymentMethod.CARD.value: "Visa / Mastercard",
    PaymentMethod.CARD_INTL.value: "International card",
    PaymentMethod.MFS_BKASH.value: "bKash",
    PaymentMethod.MFS_NAGAD.value: "Nagad",
    PaymentMethod.MFS_ROCKET.value: "Rocket",
    PaymentMethod.BANK.value: "Internet banking",
    PaymentMethod.WALLET.value: "Wallet",
}

METHOD_CHANNELS: dict[str, str] = {
    PaymentMethod.CARD.value: PaymentChannel.CARD.value,
    PaymentMethod.CARD_INTL.value: PaymentChannel.CARD.value,
    PaymentMethod.MFS_BKASH.value: PaymentChannel.MFS.value,
    PaymentMethod.MFS_NAGAD.value: PaymentChannel.MFS.value,
    PaymentMethod.MFS_ROCKET.value: PaymentChannel.MFS.value,
    PaymentMethod.BANK.value: PaymentChannel.BANK.value,
    PaymentMethod.WALLET.value: PaymentChannel.WALLET.value,
}

DEFAULT_FEE_BPS: dict[str, int] = {
    PaymentMethod.CARD.value: 220,
    PaymentMethod.CARD_INTL.value: 350,
    PaymentMethod.MFS_BKASH.value: 200,
    PaymentMethod.MFS_NAGAD.value: 200,
    PaymentMethod.MFS_ROCKET.value: 200,
    PaymentMethod.BANK.value: 200,
    PaymentMethod.WALLET.value: 200,
}

TEST_CARDS = {
    "4242424242424242": "success",
    "4000000000000002": "declined",
    "4000000000009995": "insufficient_funds",
    "5555555555554444": "success",
}

TEST_MFS = {
    "01700000000": "success",
    "01700000001": "declined",
    "01800000000": "pending",
}
