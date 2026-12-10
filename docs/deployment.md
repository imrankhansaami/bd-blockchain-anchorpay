# Deployment — BD Blockchain AnchorPay

## Environment variables

### API

| Variable | Default | Notes |
|---|---|---|
| `ENV` | `development` | Set `production` to hide demo credentials |
| `SECRET_KEY` | dev value | JWT signing key; use 32+ random bytes |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | Dashboard session |
| `DATABASE_URL` | SQLite | PostgreSQL: `postgresql+psycopg://user:pass@host:5432/db` |
| `PUBLIC_WEB_URL` | `http://localhost:3000` | Used in checkout URLs |
| `CORS_ORIGINS` | localhost | Comma-separated |
| `AUTO_APPROVE_MERCHANTS` | `true` | Set `false` in production |
| `SEED_DEMO_DATA` | `true` | Set `false` in production |
| `CHAIN_MODE` | `simulated` | `rpc` for on-chain |
| `CHAIN_RPC_URL` | `http://127.0.0.1:8545` | Hardhat/Besu |
| `CHAIN_ID` | `31337` | Must match the network |
| `CHAIN_DEPLOYMENT_FILE` | `../../contracts/deployments/localhost.json` | Addresses + ABIs |
| `CHAIN_OPERATOR_PRIVATE_KEY` | empty | Signer; use KMS/HSM in production |
| `WEBHOOK_WORKER_ENABLED` | `true` | In-process worker |
| `WEBHOOK_MAX_ATTEMPTS` | `5` | Retry cap |
| `WEBHOOK_POLL_SECONDS` | `10` | Worker interval |

### Web

| Variable | Default | Notes |
|---|---|---|
| `API_PROXY_URL` | `http://127.0.0.1:8000` | Next.js rewrite target; set at build time |

### Contracts

| Variable | Notes |
|---|---|
| `LOCALHOST_RPC_URL` | Used by the `localhost` Hardhat network (Docker: `http://chain:8545`) |
| `BESU_RPC_URL` | Besu RPC endpoint |
| `BESU_CHAIN_ID` | Besu chain ID |
| `BESU_PRIVATE_KEY` | Deployer key for Besu |

## Local

```bash
# API
cd apps/api
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt -r requirements-dev.txt
cp .env.example .env
.venv/Scripts/uvicorn app.main:app --reload --port 8000

# Web
cd apps/web
npm install
npm run dev
```

## Docker Compose

```bash
docker compose up --build
```

The stack:

1. `db` starts PostgreSQL.
2. `chain` starts a local Hardhat node.
3. `deployer` deploys contracts and writes `contracts/deployments/localhost.json`.
4. `api` waits for the deployer, starts with `CHAIN_MODE=rpc`, and seeds demo data.
5. `web` serves the standalone Next.js build and proxies `/api` to `api:8000`.

The deployment writes on-chain anchors for seeded settlement batches. If the chain service takes
longer to start, re-run the deployer or restart the API.

## Database schema

Alembic is included with a baseline migration (`apps/api/alembic/versions`). The sandbox can use
`AUTO_CREATE_TABLES=true` (the default) for a one-command start. Production should:

1. Set `AUTO_CREATE_TABLES=false`.
2. Run `alembic upgrade head` as a release job.
3. Keep migrations in the release artifact and review them like code.

Docker Compose runs the migration automatically before starting the API.

Never point a production release at SQLite. Use PostgreSQL with:
- `pool_pre_ping=True`
- a PgBouncer transaction pool at scale
- daily backups and PITR
- read replicas for reporting

## Permissioned chain (Besu)

The contracts are EVM-compatible and Hardhat-tested. For a permissioned network:

1. Create a Besu QBFT/IBFT genesis with the operator, bank, auditor and regulator nodes.
2. Deploy `SettlementRegistry`, `MerchantRegistry`, `MarketplaceEscrow` and the token used by
   escrow.
3. Grant `OPERATOR_ROLE`, `AUDITOR_ROLE` and `ARBITER_ROLE` to separate keys.
4. Point `CHAIN_RPC_URL`, `CHAIN_CHAIN_ID` and `CHAIN_DEPLOYMENT_FILE` at the network.
5. Put the operator key in a KMS/HSM-backed signer; do not ship a raw key in env in production.
6. Add a read-only regulator node if required by the pilot agreement.

The chain is an audit/anchor layer. The fiat ledger and bank settlement remain authoritative.

## Reverse proxy and TLS

Terminate TLS at a reverse proxy (Caddy, nginx, Cloudflare). Route:

- `/` → web:3000
- `/api/*` → api:8000 (or let the Next.js rewrite do it)
- Restrict `/docs` and `/openapi.json` to internal networks in production.
- Set HSTS, CSP, `X-Content-Type-Options`, `Referrer-Policy`.

## Secrets

- JWT secret: 32+ random bytes in a secret manager.
- API keys: hashed at rest; rotate quarterly.
- Webhook secrets: per endpoint; rotate by creating a new endpoint and disabling the old one.
- Chain operator key: KMS/HSM; never in git or images.
- Database credentials: secret manager, least privilege.
- KYC documents: encrypted object storage with retention policy (not implemented in this build).

## Observability

Add before launch:

- Structured logs with request IDs (the API already returns `X-Request-ID`).
- OpenTelemetry traces across checkout, ledger, settlement and chain.
- Prometheus metrics: payment success rate, p95 latency, webhook failures, anchor lag, ledger
  imbalance, settlement backlog.
- Alerts: failed anchors, webhook failure spike, settlement aging > SLA, chain RPC downtime,
  negative merchant balances, unusual refund velocity.
- Status page backed by real probes, not static text.

## Backups and recovery

- PostgreSQL: daily full + WAL/PITR; test restore quarterly.
- Contract deployment JSON and ABIs: versioned in the release artifact.
- Chain data directory: snapshot for the permissioned network; the chain can be rebuilt from
  anchors if the fiat ledger is intact.
- Webhook secrets and API key hashes: backed up with the database.
- Document a reconciliation procedure for a chain outage: queue anchors, continue fiat settlement,
  retry idempotently.

## Production go-live checklist

- [ ] PSO/PSP licence or signed licensed-partner agreement
- [ ] Bank/MFS acquiring agreements and settlement account
- [ ] PCI DSS scope validated; SAQ-A or SAQ-D as applicable
- [ ] 3-D Secure and fraud rules configured
- [ ] Merchant KYB and sanction screening workflow
- [ ] Trust & Settlement Account reconciliation
- [ ] Settlement SLA published and tested
- [ ] Refund/chargeback policy published in Bangla and English
- [ ] Data-protection impact assessment and retention policy
- [ ] Penetration test and vulnerability disclosure channel
- [ ] Incident response and status page
- [ ] Chain governance and key ceremony
- [ ] Regulator/auditor read-only access (if required)
- [ ] Load test at 5–10× peak; chaos test bank/MFS timeouts
- [ ] Runbook for settlement failure, chain outage, webhook backlog and negative balance
- [ ] Customer support SLAs and escalation
- [ ] Remove demo credentials, seed data and the example webhook endpoint
