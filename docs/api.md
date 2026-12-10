# API reference

Base URLs:

- Local: `http://localhost:8000/api/v1`
- Through the web proxy: `http://localhost:3000/api/v1`
- Production (illustrative): `https://api.bdblockchainanchorpay.dev/v1`

Interactive OpenAPI: `http://localhost:8000/docs`.

All amounts are integer minor units (poisha for BDT). All timestamps are UTC.

## Authentication

### Dashboard

`POST /api/auth/login` returns a JWT. Send it as `Authorization: Bearer <token>`.

### Merchant API

Create a key in the dashboard: **Developers → API keys**. Send either:

```http
X-API-Key: sk_test_...
```

or

```http
Authorization: Bearer sk_test_...
```

Scopes:

| Scope | Grants |
|---|---|
| `payments:read` | Read payments, customers, events |
| `payments:write` | Create payments, refunds, escrows |
| `settlements:read` | Read settlements, proofs and balance |
| `settlements:write` | Create settlement batches |
| `*` | All scopes (admin/seed only) |

## Idempotency

Send `Idempotency-Key` on `POST /v1/payments`. The same key + same body returns the original
response. The same key + a different body returns `409 conflict`.

## Endpoints

### Payments

| Method | Path | Scope | Description |
|---|---|---|---|
| POST | `/v1/payments` | `payments:write` | Create a payment and checkout URL |
| GET | `/v1/payments` | `payments:read` | List payments (`status`, `method`, `q`, `page`, `page_size`) |
| GET | `/v1/payments/{id}` | `payments:read` | Payment detail + events + refunds |
| POST | `/v1/payments/{id}/refund` | `payments:write` | Full or partial refund |

```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-API-Key: sk_test_..." \
  -H "Idempotency-Key: order_1042_attempt_1" \
  -H "Content-Type: application/json" \
  -d '{
    "reference": "ORD-1042",
    "amount_minor": 480000,
    "description": "Handwoven saree",
    "customer_name": "Ayesha Rahman",
    "customer_email": "ayesha@example.com"
  }'
```

### Payment links

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/payment-links` | JWT | Create a shareable link |
| GET | `/payment-links` | JWT | List links |
| DELETE | `/payment-links/{id}` | JWT | Cancel an unpaid link |

### Checkout (public)

| Method | Path | Description |
|---|---|---|
| GET | `/checkout/{token}` | Checkout session + methods |
| POST | `/checkout/{token}/pay` | Simulate payment (sandbox) |
| GET | `/checkout/{token}/status` | Poll status |

### Settlements

| Method | Path | Scope | Description |
|---|---|---|---|
| POST | `/v1/settlements` | `settlements:write` | Create a batch (`speed`: `t0`, `t1`, `t2`) |
| GET | `/v1/settlements` | `settlements:read` | List batches |
| GET | `/v1/settlements/{id}` | `settlements:read` | Batch + items |
| GET | `/v1/settlements/{id}/proof/{payment_id}` | `settlements:read` | Merkle proof |
| GET | `/v1/balance` | `settlements:read` | Available balance |

Proof response:

```json
{
  "settlement_id": "…",
  "batch_id": "0x…",
  "merkle_root": "0x…",
  "leaf": "0x…",
  "proof": ["0x…"],
  "chain_mode": "rpc",
  "verified_onchain": true,
  "contract_address": "0x…",
  "tx_hash": "0x…",
  "block_number": 15
}
```

### Escrow

| Method | Path | Scope | Description |
|---|---|---|---|
| POST | `/v1/escrows` | `payments:write` | Fund an escrow |
| GET | `/v1/escrows` | `payments:read` | List escrows |
| POST | `/escrows/{id}/release` | JWT | Release to seller |
| POST | `/escrows/{id}/refund` | JWT | Refund buyer |
| POST | `/escrows/{id}/dispute` | JWT | Open a dispute |
| POST | `/escrows/{id}/resolve` | Admin/ops | Resolve a dispute |

### Cross-border

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/fx/corridors` | JWT | Corridors and indicative rates |
| POST | `/fx/quotes` | JWT | Quote BDT → USD/AED/SGD/EUR |
| POST | `/payouts` | JWT | Create a payout intent |
| GET | `/payouts` | JWT | List payout intents |

### Webhooks

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/webhooks` | JWT | List endpoints |
| POST | `/webhooks` | JWT | Create endpoint (secret shown once) |
| DELETE | `/webhooks/{id}` | JWT | Disable endpoint |
| POST | `/webhooks/{id}/test` | JWT | Send a test delivery |
| GET | `/webhooks/{id}/deliveries` | JWT | Delivery log |
| POST | `/webhooks/deliveries/{id}/replay` | JWT | Replay a delivery |

### Public

| Method | Path | Description |
|---|---|---|
| GET | `/api/public/status` | Component status + incidents |
| GET | `/api/public/stats` | Platform stats |
| GET | `/api/public/proofs/{settlement_id}/{payment_id}` | Public proof |
| GET | `/api/public/config` | Brand, methods, corridors, chain |

## Webhook signature

```http
X-AnchorPay-Event: payment.captured
X-AnchorPay-Delivery: 8c6e...
X-AnchorPay-Signature: sha256=<hex>
```

Verify with HMAC-SHA256 over the raw body and your endpoint secret. Never fulfil an order from the
browser redirect alone.

## Errors

```json
{ "detail": "Human-readable message", "code": "machine_code" }
```

| Status | Code examples | Meaning |
|---|---|---|
| 400 | `no_eligible_payments` | Nothing to settle |
| 401 | `unauthorized` | Missing/invalid JWT or API key |
| 403 | `forbidden` | Role or scope missing; inactive merchant |
| 409 | `conflict`, `duplicate_reference` | Duplicate reference/idempotency conflict |
| 410 | `expired` | Checkout expired |
| 422 | `validation_error`, `insufficient_balance` | Invalid input or balance |
| 502 | `chain_error` | On-chain anchor/escrow failed |

## Test data

| Channel | Success | Decline | Pending |
|---|---|---|---|
| Card | `4242 4242 4242 4242` | `4000 0000 0000 0002` | — |
| Card insufficient | — | `4000 0000 0000 9995` | — |
| bKash | `01700000000` | `01700000001` | `01800000000` |
| Internet banking | any listed bank | — | — |
