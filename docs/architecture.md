# Architecture

## System context

BD Blockchain AnchorPay is a merchant payment gateway and settlement layer. It separates **money movement**,
**bookkeeping**, and **proof**:

- The **payment API** orchestrates acquirer/MFS adapters and the hosted checkout.
- The **ledger** is the authoritative record of money movements.
- The **settlement service** groups captures, computes net payouts and anchors Merkle roots.
- The **chain adapter** writes batch roots and escrow state to a permissioned EVM chain.
- The **web app** is a separate Next.js client; it never holds card data.

```mermaid
flowchart TB
  subgraph Client
    C[Customer]
    M[Merchant]
  end
  subgraph Edge
    W[Next.js web]
    P[/api proxy/]
  end
  subgraph Core
    A[FastAPI]
    AUTH[Auth + RBAC]
    PAY[Payment orchestration]
    FEE[Fee engine]
    LED[Double-entry ledger]
    SET[Settlement engine]
    ESC[Escrow service]
    FX[FX quote / payout]
    WH[Webhook worker]
  end
  subgraph Data
    DB[(PostgreSQL)]
    R[(Redis optional)]
  end
  subgraph Chain
    SR[SettlementRegistry]
    ME[MarketplaceEscrow]
    MR[MerchantRegistry]
    B[(Permissioned EVM)]
  end
  C --> W
  M --> W
  W --> P --> A
  A --> AUTH
  A --> PAY
  PAY --> FEE
  PAY --> LED
  PAY --> DB
  SET --> LED
  SET --> SR
  ESC --> LED
  ESC --> ME
  A --> WH
  WH --> M
  SR --- B
  ME --- B
  MR --- B
```

## Services

### API (`apps/api`)

FastAPI with synchronous SQLAlchemy. Routers are split by surface:

- `/api/auth/*` — register, login, me, change password.
- `/api/merchants/*` — profile, KYC, stores, API keys, balance, ledger, fees.
- `/api/payments/*` — dashboard payment list/detail/refund.
- `/api/v1/*` — public merchant API using scoped API keys.
- `/api/checkout/*` — public hosted checkout.
- `/api/payment-links/*` — dashboard links.
- `/api/settlements/*` — batches and proofs.
- `/api/escrows/*` — marketplace escrow.
- `/api/fx/*`, `/api/payouts/*` — cross-border quotes and payouts.
- `/api/webhooks/*` — endpoint management, test, deliveries, replay.
- `/api/dashboard/*` — aggregates.
- `/api/admin/*` — merchant review, anchors, payouts, audit, trial balance.
- `/api/public/*` — status, stats, public proofs.

### Web (`apps/web`)

Next.js App Router with a server-side rewrite from `/api/*` to the FastAPI service. The browser
holds a JWT in local storage; API keys are only used server-to-server. Public checkout and proof
verification do not require auth.

### Contracts (`contracts`)

| Contract | Responsibility |
|---|---|
| `SettlementRegistry` | Anchors `(batchId, merkleRoot, totalNet, itemCount, currency, metadataURI)`; role-gated; supports revocation |
| `MarketplaceEscrow` | Holds a sandbox ERC-20; creates, releases, refunds, disputes and resolves orders |
| `MerchantRegistry` | Stores KYC attestation hashes, payout address and active status |
| `MockBDT` | 2-decimal sandbox token; no monetary value |

The contracts use OpenZeppelin `AccessControl`, `Pausable`, `ReentrancyGuard` and `SafeERC20`.
The fiat ledger remains authoritative; the chain is an audit/anchor layer and escrow state mirror.

## Data model

Core tables:

- `users`, `merchants`, `stores`, `api_keys`
- `customers`, `payments`, `payment_events`, `refunds`
- `settlements`, `settlement_items`
- `ledger_accounts`, `ledger_entries`
- `escrows`, `disputes`
- `webhook_endpoints`, `webhook_deliveries`
- `payouts`, `fx_quotes`
- `audit_logs`, `idempotency_records`

Money is always an integer in minor units (`poisha` for BDT). Currency is stored explicitly.
`UTCDateTime` normalises timestamps across SQLite and PostgreSQL.

## Payment lifecycle

```mermaid
stateDiagram-v2
  [*] --> created
  created --> pending: wallet pending
  created --> captured: success
  created --> failed: decline
  pending --> captured: confirm
  pending --> failed: decline
  captured --> partially_refunded: partial refund
  captured --> refunded: full refund
  created --> cancelled: link cancelled
  created --> expired: timeout
```

Fee is calculated at capture using the merchant's method rates. A capture posts a balanced
journal. A refund reverses the fee proportionally and posts a reverse journal.

## Ledger

Every journal has a shared `transaction_id` and must satisfy:

```
sum(debits) == sum(credits) > 0
```

Capture:

```
Dr gateway_cash          amount
  Cr merchant_payable    net
  Cr fee_revenue         fee
```

Refund:

```
Dr merchant_payable      net_refund
Dr fee_revenue           fee_refund
  Cr gateway_cash        gross_refund
```

Settlement:

```
Dr merchant_payable      net_batch
  Cr gateway_cash        net_batch
```

Escrow fund / release / refund:

```
Fund:    Dr gateway_cash       Cr escrow_liability
Release: Dr escrow_liability   Cr merchant_payable + fee_revenue
Refund:  Dr escrow_liability   Cr gateway_cash
```

The trial balance must satisfy `assets == liabilities + revenue + equity`. The admin console
exposes it.

## Settlement and Merkle proofs

1. Select captured, unsettled, non-refunded payments eligible for the speed (T+0/T+1/T+2).
2. Build a canonical leaf per item:
   `keccak256(payment_id|merchant_id|gross_minor|fee_minor|net_minor|currency)`.
3. Build a sorted-pair Merkle tree and root.
4. Persist `Settlement` + `SettlementItem` rows with `position`.
5. Anchor the root through `SettlementRegistry.anchorSettlement`.
6. Post the ledger journal and emit `settlement.anchored`.
7. Proof endpoint recomputes the path from sibling leaves; the public verifier recomputes the
   root in the browser with ethers.

The contract's `verify(batchId, leaf, proof)` uses OpenZeppelin `MerkleProof.verify`, so a proof
can be checked on-chain without exposing payment data.

## Chain adapter

`app/services/chain.py` has two modes:

- `simulated`: returns a deterministic-looking tx hash, no RPC. Used for tests and local demos.
- `rpc`: signs transactions with `CHAIN_OPERATOR_PRIVATE_KEY`, sends to Hardhat/Besu, waits for
  the receipt, and calls `verify` for proof checks.

The deployment file (`contracts/deployments/localhost.json`) contains addresses and ABIs. In
production, the operator key belongs in a KMS/HSM, not an env file.

## Escrow

The fiat leg sits in a trust account; the on-chain contract holds a sandbox/ tokenised-deposit
asset. State transitions:

`Funded → Released | Refunded | Disputed → Resolved`.

Only the buyer or operator can release; seller/operator can refund; buyer can dispute; an
authorised arbiter resolves. Release is time-gated by `releaseAfter`.

## Webhooks

- Event enqueued per active endpoint subscription.
- HMAC-SHA256 signature over the raw body.
- Exponential backoff; max attempts configurable.
- Delivery logs with response code/body; manual replay.
- Worker runs in-process for the demo; use Celery/RQ/Redis or a queue in production.

## Scaling and operations

- Move the webhook worker and settlement anchor worker to a queue (Redis + Celery/RQ).
- Use PostgreSQL with a connection pool; keep the ledger append-only.
- Add read replicas for dashboard/reporting.
- Partition `payments` and `ledger_entries` by month at high volume.
- Add a Redis-backed rate limiter and idempotency cache at the edge.
- Run the chain adapter as a separate signer service with a KMS key.
- Add OpenTelemetry traces, Prometheus metrics and a status page backed by real probes.
- Back up PostgreSQL, contract deployment artifacts and the chain data directory.
