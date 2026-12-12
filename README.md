# BD Blockchain AnchorPay

**Payments you can verify.**

[![Live preview](https://img.shields.io/badge/live_preview-GitHub_Pages-0f766e)](https://imrankhansaami.github.io/bd-blockchain-anchorpay/)

![BD Blockchain AnchorPay home](docs/screenshots/home.png)

BD Blockchain AnchorPay is a production-grade reference implementation of a merchant payment
gateway for Bangladeshi marketplaces: hosted checkout, double-entry settlement, marketplace
escrow, cross-border quotes and permissioned on-chain proofs.

> **Important:** this is a reference implementation, not a licensed payment service. Live
> payments require a Bangladesh Bank PSO/PSP licence or a licensed partner, bank/MFS acquiring
> agreements, PCI DSS validation and applicable data-protection compliance. Crypto is not
> accepted, held or settled.

---

## Live demo

**https://imrankhansaami.github.io/bd-blockchain-anchorpay/**

GitHub Pages serves a static preview of the marketing site and the hosted checkout demo. The
checkout is fully interactive (sandbox card `4242 4242 4242 4242`), but GitHub Pages cannot run
the FastAPI + Postgres backend, so the merchant dashboard, admin console and proof verifier need
the full stack. Run it locally with Docker Compose or the commands below.

The static preview is deployed by [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
on every push to `main`. It includes a channel explorer with cards, MFS, banks, wallets, an EMI
calculator, Bangla QR, a demo invoice, industry solutions and plugin/SDK content.

### EPS founder briefing

A private, no-index briefing page is available at
[`/pitch/eps`](https://imrankhansaami.github.io/bd-blockchain-anchorpay/pitch/eps/). It positions
AnchorPay as an add-on settlement and audit layer beside the EPS gateway, with a 30-day technical
collaboration ask and a Bangla summary. The 10-minute talk track, demo checklist and objection
handling are in [`docs/pitch/eps-demo-script.md`](docs/pitch/eps-demo-script.md).

### Languages & themes

The marketing site ships in **English** (`/`) and **Bangla** (`/bn`), with a language switcher in
the navigation. Both routes support **light and dark mode**; the choice is saved in the browser
and defaults to the system preference. The merchant dashboard and admin console currently remain
English and use the light application theme.

| English | বাংলা |
|---|---|
| ![English homepage](docs/screenshots/home.png) | ![Bangla homepage](docs/screenshots/home-bn.png) |

| Payment methods, EMI & Bangla QR | Invoice demo |
|---|---|
| ![Payment methods and EMI](docs/screenshots/payment-methods.png) | ![Invoice demo](docs/screenshots/invoice-demo.png) |

### Run locally

If the stack is running locally:

| Role | URL | Credentials |
|---|---|---|
| Merchant dashboard | http://localhost:3000/login | `merchant@anchorpay.dev` / `Merchant123!` |
| Admin console | http://localhost:3000/login | `admin@anchorpay.dev` / `Admin123!` |
| Hosted checkout | http://localhost:3000/checkout/demo_checkout_001 | Sandbox card `4242 4242 4242 4242` |
| Public proof verifier | http://localhost:3000/verify | Open a settlement → Proof → copy the verifier link |

The merchant demo has seeded payments, settlements, escrow orders, a webhook endpoint and a
cross-border payout. Use **Merchant demo** / **Admin demo** on the login page.

> Branding note: the visible product name is **BD Blockchain AnchorPay**. Internal package names,
> Python module names, database names and demo email domains remain `anchorpay` so existing
> imports, migrations and demo credentials keep working.

| Merchant dashboard | Hosted checkout |
|---|---|
| ![Merchant dashboard](docs/screenshots/dashboard.png) | ![Hosted checkout](docs/screenshots/checkout.png) |

| Public proof verifier | Operations console |
|---|---|
| ![Public proof verifier](docs/screenshots/proof.png) | ![Operations console](docs/screenshots/admin.png) |

---

## Why this exists

The Bangladeshi gateway market is crowded on payment methods and thin on settlement trust.
BD Blockchain AnchorPay's thesis is that the next differentiator is not another checkout page: it is
**transparent settlement, developer experience and a verifiable audit trail**.

What this build demonstrates:

- **T+0/T+1/T+2 settlement** with a real double-entry ledger.
- **Merkle proofs** for every settlement batch, anchored on a permissioned EVM chain.
- **Marketplace escrow** with release, refund and dispute paths.
- **Cross-border quotes** and payout intents with a compliance checklist.
- **Developer-first API** with scoped keys, idempotency, signed webhooks and replay.
- **Marketplace/e-commerce vertical** with stores, customers, payment links and refunds.

The full competitive analysis of EPS and the Bangladesh market is in
[`docs/eps-competitive-analysis.md`](docs/eps-competitive-analysis.md).

---

## Stack

| Layer | Technology |
|---|---|
| Web | Next.js 16, React 19, Tailwind CSS 4, DaisyUI 5, Recharts, Inter + Noto Sans Bengali |
| API | FastAPI, SQLAlchemy 2, Pydantic 2, JWT, Argon2 |
| Ledger | PostgreSQL / SQLite, integer minor units, balanced journals |
| Chain | Solidity 0.8.28, Hardhat 2, OpenZeppelin 5, ethers 6 |
| Chain target | Permissioned EVM (Hardhat local; Besu/QBFT-ready config) |
| Docs / SDKs | OpenAPI, Markdown, TypeScript SDK, Python SDK |
| Deploy | GitHub Pages (static preview), Docker Compose (full stack), standalone Next.js build |

---

## Features

### Merchant
- Hosted checkout with card, bKash, Nagad, Rocket, internet banking and Bangla QR (sandbox adapters)
- 33+ channel connector model: cards, 10 MFS, 10 banks and 4 wallets
- EMI calculator and sandbox EMI preview for 30+ bank card plans
- Payment links with QR code and WhatsApp sharing
- Invoice demo with hosted checkout, partial payments, tips and print/save-PDF
- Subscription-ready content: tokenized cards, scheduled charges and retries
- Refunds (full/partial) with proportional fee reversal
- Customer records, risk flags and full payment timeline
- Settlement batches with Merkle proofs and bank payout references
- Marketplace escrow: fund, release, refund, dispute and resolve
- Cross-border quote calculator and payout intents
- Merchant profile, KYC hash, fee schedule and password change

### Developer
- Scoped API keys (`payments:read`, `payments:write`, `settlements:read`, `settlements:write`)
- `Idempotency-Key` on payment creation; replay-safe responses
- HMAC-SHA256 signed webhooks with retries, delivery logs and replay
- Sandbox test cards and simulated pending/declined states
- TypeScript SDK and Python SDK
- Plugin/SDK surface for WordPress/WooCommerce, Shopify, Magento, OpenCart, PrestaShop,
  Odoo, Android, iOS and React Native
- OpenAPI docs at `/docs` on the API and a product docs page at `/docs` on the web

### Operations
- Admin/ops console: merchant review, KYC approval, suspend/activate
- Retry failed settlement anchors; mark bank payouts
- Trial balance and audit log
- Permissioned chain health and public status page

### Blockchain
- Static proof demo: a real keccak256 Merkle path recomputed in the browser on `/verify`
- `SettlementRegistry.sol`: batch Merkle roots, role-gated anchors, revocation
- `MarketplaceEscrow.sol`: funded/released/refunded/disputed/resolved state machine
- `MerchantRegistry.sol`: KYC attestation hashes and payout addresses
- `MockBDT.sol`: sandbox 2-decimal settlement token (no monetary value)
- No public token, no crypto custody, no retail crypto acceptance

---

## Architecture

```mermaid
flowchart LR
  C[Customer] -->|hosted checkout| W[Next.js web]
  M[Merchant] -->|dashboard / API| A[FastAPI]
  W -->|/api proxy| A
  A --> DB[(PostgreSQL)]
  A --> L[Double-entry ledger]
  A --> Q[Webhook worker]
  Q --> H[Merchant endpoint]
  A -->|anchor batch| R[SettlementRegistry]
  A -->|escrow calls| E[MarketplaceEscrow]
  R --- B[(Permissioned EVM / Hardhat / Besu)]
  E --- B
  B --> V[Public verifier]
```

### Money flow

1. Merchant creates a payment (`POST /v1/payments`) or a payment link.
2. Customer pays on the hosted checkout. The sandbox acquirer returns success, decline or pending.
3. On capture, the ledger posts:
   - **Debit** gateway cash (asset)
   - **Credit** merchant payable (liability)
   - **Credit** fee revenue
4. A settlement groups eligible captures. Each item gets a leaf; the batch gets a Merkle root.
5. The root is anchored on the permissioned chain. The ledger debits merchant payable and credits
   gateway cash for the net payout.
6. The merchant/auditor verifies the proof at `/verify`; the browser recomputes the root.

### Ledger accounts

| Code | Type | Purpose |
|---|---|---|
| `gateway_cash` | asset | Funds received from acquirers |
| `merchant_payable:{merchant_id}` | liability | Merchant's available balance |
| `fee_revenue` | revenue | Platform fees |
| `escrow_liability` | liability | Marketplace funds held |
| `payout_clearing` | liability | Payouts in progress |

Every journal must balance; `ledger.post` rejects an unbalanced transaction.

---

## Quick start

### Prerequisites

- Node.js 22+ (npm 10+)
- Python 3.12+
- Optional: Docker (for Compose), Hardhat node (for on-chain mode)

### 1. API

```bash
cd apps/api
python -m venv .venv
# Windows:
.venv\Scripts\pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

The API seeds demo data automatically (`SEED_DEMO_DATA=true`). SQLite is used by default; set
`DATABASE_URL` to PostgreSQL for production-like runs. The initial Alembic migration is included:

```bash
alembic upgrade head
```

Set `AUTO_CREATE_TABLES=false` when migrations own the schema.

### 2. Web

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000. The web app proxies `/api/*` to `http://127.0.0.1:8000`; override
with `API_PROXY_URL`.

### 3. Contracts (optional, on-chain mode)

```bash
cd contracts
npm install
npx hardhat test
npx hardhat node                     # terminal A
npx hardhat run scripts/deploy.ts --network localhost   # terminal B
```

Then run the API with:

```bash
CHAIN_MODE=rpc
CHAIN_RPC_URL=http://127.0.0.1:8545
CHAIN_DEPLOYMENT_FILE=../../contracts/deployments/localhost.json
CHAIN_OPERATOR_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

That private key is the public Hardhat account #0; never use it with real funds. For a
permissioned Besu network, point `CHAIN_RPC_URL` at the Besu RPC and set the matching chain ID
and operator key.

### 4. Tests

```bash
# API
cd apps/api
.venv\Scripts\pytest -q          # 24 tests
.venv\Scripts\ruff check app scripts

# Contracts
cd contracts
npx hardhat test                 # 6 tests
```

---

## Docker Compose

```bash
docker compose up --build
```

Services:

- `db`: PostgreSQL 16
- `chain`: Hardhat node (permissioned local chain)
- `deployer`: compiles/deploys contracts and writes `contracts/deployments/localhost.json`
- `api`: FastAPI with `CHAIN_MODE=rpc`
- `web`: standalone Next.js build

The API starts after the deployer completes and anchors seeded batches on-chain. The web proxy is
built with `API_PROXY_URL=http://api:8000`.

---

## What is real vs sandbox

| Capability | This build | Live requirement |
|---|---|---|
| Cards | Sandbox simulator with test cards | Bank/PSP acquiring agreement, 3-D Secure, PCI DSS |
| bKash / Nagad / Rocket | Sandbox simulator | MFS merchant agreement and certification |
| Internet banking | Sandbox simulator | Bank integration and settlement account |
| Settlement ledger | Fully implemented | Trust & Settlement Account / bank partner |
| Merkle proofs | Fully implemented, Hardhat/Besu | Permissioned consortium nodes and governance |
| Escrow | Fully implemented (fiat ledger + EVM mirror) | Licensed operator + trust account + legal terms |
| Cross-border | Quote/payout intent sandbox | AD bank, corridor partner, Bangladesh Bank approval |
| Webhooks | Fully implemented | Public endpoint and secret management |
| Crypto | Not supported | Prohibited for retail use in Bangladesh |

**No real money moves in this repository.**

---

## Security

- Passwords hashed with Argon2; API keys stored as SHA-256 hashes.
- JWT access tokens with role claims; role-based dependencies.
- Hosted checkout is designed for SAQ-A scope; card data is never persisted.
- Webhooks signed with HMAC-SHA256 over the raw body.
- Audit log for merchant, payment, settlement, escrow and admin actions.
- Idempotency records prevent duplicate payment creation.
- Chain operator keys are env-only; deploy with a KMS/HSM in production.
- Contract roles separate operator, auditor, arbiter and admin.

See [`docs/compliance.md`](docs/compliance.md) for the regulatory checklist.

---

## Repository map

```text
apps/
  api/                 FastAPI service, ledger, chain adapter, tests
  web/                 Next.js dashboard, checkout, verifier, admin
contracts/             Solidity contracts, Hardhat tests, deploy scripts
packages/
  sdk-js/              TypeScript SDK
  sdk-python/          Python SDK
docs/
  eps-competitive-analysis.md
  architecture.md
  api.md
  deployment.md
  compliance.md
docker-compose.yml
```

---

## API example

```bash
curl -X POST http://localhost:8000/api/v1/payments \
  -H "X-API-Key: sk_test_demo_anchorpay_2026" \
  -H "Idempotency-Key: order_1042_attempt_1" \
  -H "Content-Type: application/json" \
  -d '{
    "reference": "ORD-1042",
    "amount_minor": 480000,
    "description": "Handwoven saree"
  }'
```

Response:

```json
{
  "id": "b4436f85-...",
  "reference": "ORD-1042",
  "amount_minor": 480000,
  "fee_minor": 10560,
  "net_minor": 469440,
  "status": "created",
  "checkout_url": "http://localhost:3000/checkout/..."
}
```

Then verify server-side with `GET /v1/payments/{id}` and only fulfil when `status` is `captured`.

---

## Tests and quality gates

```bash
cd apps/api && .venv\Scripts\pytest -q && .venv\Scripts\ruff check app scripts
cd contracts && npx hardhat test
cd apps/web && npm run build
```

Current status:

- API: **24 tests passing**
- Contracts: **6 tests passing**
- Web: **production build passing**

---

## Motion & credits

The site uses free Lottie animations from [LottieFiles](https://lottiefiles.com) under the Lottie
Simple License: payment success, processing, security shield and blockchain loading. The hero
uses a Pexels stock video loop; the cross-border section adds a Mixkit city loop. Both have
layered parallax, grain and gradient overlays.

The header follows a Stripe-inspired layout: a compact logo, Product/Solutions/Developers
mega-menus, language and theme controls and a primary CTA. Inter is the Latin typeface; Noto Sans
Bengali handles Bangla copy.

Interaction layers include Motion for scroll reveals and springs, Lenis for smooth scrolling,
Anime.js for the hero rail, settlement pipeline and dashboard chart draw, and Three.js for the
hero orbit and permissioned proof lattice. Media is stored locally in `apps/web/public/animations` and
`apps/web/public/video`; see [`docs/credits.md`](docs/credits.md).

## License

MIT for the code in this repository. The BD Blockchain AnchorPay name and brand are illustrative.
