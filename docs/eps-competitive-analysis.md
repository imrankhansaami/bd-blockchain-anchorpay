# EPS (Easy Payment System) — Competitive & Deficiency Analysis
### With a blockchain strategy for Bangladesh
**Prepared:** December 2026  
**Scope:** Public information only. Figures and rules change; verify with Bangladesh Bank and each provider before acting.

---

## 0. Executive summary

EPS is a Bangladesh Bank-licensed **Payment System Operator (PSO)** operated by **Optimum Solution & Services Limited (OSSL)**. It sells a merchant payment gateway (cards, MFS, internet banking), payment links, a Bangla QR product, EMI, and business process automation. Its public pricing is simple: **BDT 15,000 one-time (non-refundable), 2.2% cards, 2.0% MFS/internet banking**.

EPS is a legitimate, PCI DSS-certified gateway with real bank and wallet integrations. But it is **not differentiated** from a crowded field. The observable gaps are less about "missing payment methods" and more about:

1. **Settlement opacity and friction** — manual withdrawal, hold period, bank-working-day cycles, no public SLA/status page.
2. **Weak developer experience** — dated auth model, thin docs, hosted redirect only, official SDKs only appearing in 2026, an unofficial Node SDK, no public API versioning/changelog/idempotency story.
3. **Trust and transparency gaps** — a refund policy page with template placeholders and conflicting timelines; a Google Play app whose data-safety label says data is not encrypted; very low app adoption; no public uptime/incident history.
4. **Product breadth without vertical depth** — many industry landing pages, but no subscriptions, split/marketplace payouts, softPOS, cross-border payouts, BNPL, or working-capital products that create switching costs.
5. **Brand and positioning** — generic "easy payment system" messaging, and the name "EPS" collides globally with the established European **EPS (Electronic Payment Standard)** used by Shopify, which hurts international discoverability.

**The strategic opening is not "EPS with a blockchain."** It is **"the settlement and trust layer that EPS and its peers don't provide"** — transparent, near-instant settlement; developer-first APIs; vertical workflows; and a permissioned ledger that gives merchants, banks and PSPs a shared, verifiable record. Public-chain crypto payments are effectively prohibited in Bangladesh, so a compliant blockchain strategy must be **permissioned, bank-partnered, and regulator-sandboxed** — not a retail token wallet.

---

## 1. EPS snapshot

| Item | What is publicly known |
|---|---|
| Legal entity | Optimum Solution & Services Limited (OSSL) |
| Licence | Bangladesh Bank **PSO** (Payment System Operator), PCI DSS certified (renewed to v4.0.1) |
| Founded | LinkedIn lists 2021 |
| HQ | 38 Sonargaon Janapath Road, Sector-11, Uttara, Dhaka; older listings show Gulshan |
| Core product | Hosted payment gateway: Visa, Mastercard, Amex, DBBL/MTB cards, bKash, Nagad, Rocket, OK Wallet, MyCash, internet banking, Bangla QR, payment links, EMI, BPA |
| Pricing | BDT 15,000 one-time non-refundable; 2.2% card; 2.0% MFS; 2.0% internet banking |
| Settlement | Transactions held ~24 hours per third-party review; manual withdrawal; minimum BDT 500; processed on bank working days; dashboard shows schedule |
| Banking partner | Southeast Bank in the setup reviewed by EcomBangla (2026) — confirm current arrangement |
| Support | Phone 09609-377377, email support@eps.com.bd, WhatsApp, merchant dashboard tickets; "24/7" claimed |
| App | "EPS - Easy Payment System" on Google Play: 500+ downloads (one listing says 1,000+), ~3.3–3.7 stars from 6–7 reviews, last updated Feb 2025; data-safety label says "Data isn't encrypted" |
| SDKs | EPS-PG GitHub org; Laravel, Flutter, Node, PHP, ASP.NET MVC, WHMCS, WooCommerce; most created Jan–Feb 2026; Node SDK describes itself as unofficial |

### The public inconsistency worth noticing

- EPS marketing says **"priority settlement / short settlement window"** and **"settlement on all bank working days."**
- A third-party merchant review reports a **~24-hour hold, manual withdrawal, minimum BDT 500, bank-working-day processing.**
- The FAQ answers "when will my settlement be processed?" with "according to the applicable settlement schedule" — i.e., it does not publish the schedule.
- A review site summarizes settlement as **"typically 2 days a week."**

These may all be true for different merchant tiers, but a merchant cannot tell which one applies before signing. **That is the deficiency: not necessarily the speed, but the opacity.**

---

## 2. Deficiency audit

Each row: observed gap → evidence → business impact → what to do instead.

### 2.1 Settlement & treasury

| Observed gap | Evidence | Impact | Fix |
|---|---|---|---|
| Settlement timing not published as a merchant-facing SLA | FAQ says "according to the applicable settlement schedule"; no public schedule | Merchants can't forecast cash flow; support tickets; churn to competitors promising T+0/T+1 | Publish tiered SLAs (T+0/T+1/T+2), real-time settlement tracker, API + webhook on settlement state |
| Manual withdrawal and minimum threshold | Third-party review: ~24h hold, manual request, min BDT 500 | Cash locked; micro-merchants excluded; ops burden | Auto-sweep, instant settlement for low-risk merchants, configurable thresholds |
| Single bank dependency | Southeast Bank named as banking partner in one review | Correlated downtime/rail outages; no redundancy | Multi-bank acquiring/routing; failover; disclose bank partners |
| No public uptime/status page | None found | Merchants discover outages from customers | Status page, incident history, SLOs, proactive notifications |
| Settlement/refund policy is a template in places | Public refund page contains `[Company]` and `______.eps.com.bd` placeholders; timelines conflict (3–5 days vs 7 working days; 90-working-day claim window) | Looks unfinished; disputes become subjective; regulatory/consumer-risk exposure | Rewrite with real entity name, one timeline, examples, appeal path, Bangla version |

### 2.2 Developer experience & API

| Observed gap | Evidence | Impact | Fix |
|---|---|---|---|
| Dated auth: username/password + HMAC-SHA512 `X-Hash`, token endpoint | Public SDK code: `/v1/Auth/GetToken`, `InitializeEPS`, `CheckMerchantTransactionStatus` | Credential handling friction; harder to build secure server-to-server integrations | API keys + OAuth2 client credentials, scoped keys, rotation, IP allowlists |
| Hosted redirect is the main flow | SDKs open a WebView/redirect and detect `eps.com.bd/?Status=` | No embedded checkout; poor mobile conversion; no control over UX | Add embedded checkout/SDK, saved payment methods/tokenization, native SDKs |
| No visible idempotency keys, versioning, changelog, OpenAPI spec | Public docs/SDKs show none | Duplicate charges on retries; breaking changes surprise integrators | Idempotency-Key header, versioned API, OpenAPI 3.1, changelog, deprecation policy |
| Official SDK coverage is thin/new | Flutter `v0.0.1`; Node SDK says "unofficial — EPS does not provide an official Node.js SDK"; repos created 2026 with few commits | Most modern stacks (Node/TS, Python, Go, React Native) lack first-class support | Ship and maintain official SDKs + plugins; publish Postman/Bruno collection; test against sandbox in CI |
| Sandbox is account-gated and under-documented | "Create Sandbox Account"; no public test cards/scenarios found | Integration takes longer; support load | Self-serve sandbox, test cards, simulated MFS success/fail/pending, time-travel for settlement |
| Webhook/IPN reliability unclear | IPN exists; no public signature/replay/retry docs found | Missed payments and reconciliation breaks | Signed webhooks, retries with backoff, replay endpoint, delivery logs, dead-letter queue |

### 2.3 Product gaps

| Missing capability | Why it matters | Competitor reference |
|---|---|---|
| Subscriptions / recurring billing | SaaS, schools, gyms, NGOs, memberships need automatic billing | SSLCommerz and aamarPay advertise EMI/links; Stripe/Razorpay make subscriptions core |
| Split payments / marketplace payouts | Marketplaces, delivery, creators need multi-party settlement | Stripe Connect, Razorpay Route, Paystack split |
| SoftPOS / Android POS | Card acceptance at the counter without hardware | Banks and global PSPs; bKash QR owns the low end |
| Cross-border payouts / collections | Freelancers, exporters, agencies, remittance | aamarPay + Simpaisa explicitly target cross-border; Payoneer/Wise serve freelancers |
| BNPL beyond card EMI | bKash Pay Later, bank nano-loans are growing | bKash Pay Later, City Bank, Daraz EMI |
| Working capital / receivables financing | Merchants want cash before settlement | Stripe Capital, Razorpay Capital, bKash merchant lending |
| Multi-currency pricing | International customers see BDT only | Stripe/2Checkout/Paddle |
| Apple Pay / Google Pay | Mobile checkout conversion | Global gateways |
| Invoicing + WhatsApp payment links | F-commerce is huge in Bangladesh | aamarPay invoice generator, PortPos SendBill |
| ERP accounting integrations | Reconciliation to Tally/SAP/Xero | Enterprise expectation |

**Note:** breadth is not automatically good. EPS already has many methods; the gap is **depth in workflows merchants use every day**.

### 2.4 Trust, brand & transparency

| Observed gap | Evidence | Impact |
|---|---|---|
| Generic positioning | Copy repeats "easy, fast, secure, low cost"; industry pages are near-duplicates | No reason to choose EPS over SSLCommerz/aamarPay on anything except setup fee |
| Global name collision | "EPS" is also the European **Electronic Payment Standard** (Austrian bank-transfer method) recognized by Shopify | International SEO/brand confusion; harder to expand beyond BD |
| Claims that need proof | "No extra fees for international payments"; "24/7"; "real-time" dashboard | Erodes trust when the contract says otherwise; regulatory risk |
| Thin social proof | No named case studies with metrics; few app reviews; low app installs | Enterprise buyers need references |
| App data-safety label | Google Play listing says "Data isn't encrypted" | A payments app saying this is a serious trust red flag (even if a declaration error) |
| No security disclosure page / bug bounty | None found | Security researchers have no channel; PCI scope confidence lower |
| Refund policy placeholders | `[Company]`, `______.eps.com.bd` | Suggests process immaturity; invites disputes |

### 2.5 Support & operations

| Observed gap | Evidence | Impact |
|---|---|---|
| "24/7" claim vs channel reality | Phone/email/WhatsApp/tickets; no public live-chat or incident communication | Merchants can't get help during a live outage |
| Manual refund process | Email with a table of transaction details; 3–7 day timelines | Slow refunds; card-scheme deadlines; poor CX |
| No published support SLA | None found | Enterprise procurement blocks |
| Onboarding document surprises | Google Play review (May 2026) reports extra documents demanded after payment and refund refused | Bad first impression; chargebacks/reputation risk; fix with an upfront checklist and a refundable/credited setup fee |

### 2.6 Business model

| Observed gap | Impact |
|---|---|
| Revenue concentrated in MDR + a non-refundable setup fee | Price war with Moneybag (BDT 999 setup), PortPos (no setup), aamarPay (2.0% wallets) compresses margins |
| No SaaS/platform revenue | No recurring revenue from tools merchants would pay for (reconciliation, invoicing, analytics) |
| No monetization of speed | Instant settlement is valuable; competitors don't price it explicitly |
| Consumer app strategy unclear | 500+ downloads is not a consumer business; competing with bKash/Nagad head-on is a losing game |

---

## 3. Competitive landscape

### 3.1 Bangladesh gateways / PSOs

| Provider | Position | Published pricing | Strengths | Weaknesses / opening |
|---|---|---|---|---|
| **SSLCommerz** | Market leader, since 2010; 18,000+ businesses | BDT 25,500 setup; 2.5% (Amex 3.5%) | 33+ methods, EMI 30+ banks, plugins, enterprise logos, free 7-day trial, brand trust | Highest setup fee; slower/legacy feel; support complaints; innovation pace |
| **aamarPay** | SME/f-commerce challenger, since 2015 | Growth: 2.55% cards / 2.00% wallets; Easy Trx: 2.75% / 2.20%; education 1.85% / 1.75% | Fast onboarding, published rates, plugins, invoice/link tools; acquired by Simpaisa (2026) for cross-border | Regulatory/reputational scrutiny after ownership change (allegations denied); integration depth |
| **EPS** | Low-cost PSO | BDT 15,000; 2.2% / 2.0% | Lowest published setup among majors, EMI, QR, links, BPA, PCI DSS | Settlement opacity, DX, trust pages, brand, product depth |
| **shurjoPay** | First PSO (2016), education niche | On quote | 18 channels, EMI 36+ banks, school/university workflow, public-sector trust | Less visible to SMEs; quote-only pricing |
| **PortPos (PortWallet)** | No-setup-fee challenger | No signup fee; 2.5% cards, 2.2% MFS/net banking + BDT 1/txn | Transparent pricing, invoices, links, developer docs | Brand awareness; enterprise depth |
| **Moneybag** | Price disruptor | Launch BDT 999 setup; 2.10% MFS; tiered plans | Very low entry cost, tiered settlement, EMI on higher tiers | Newer; trust/scale |
| **PayStation** | PSO focused on compliance/visibility | On quote | Real-time dashboard, fast settlement, PSO status | Smaller ecosystem; pricing opacity |
| **bKash Merchant** | Wallet-native acquirer | On application | 80M+ customers, 800k QR merchant points, tokenized PG, Pay Later, instant wallet | Closed-loop; not a full card gateway |
| **Nagad Merchant** | Wallet-native acquirer | On application | Large wallet base, government-linked | Closed-loop; API/merchant tooling less open |

**Market structure:** 11 PSOs hold valid licences (TBS, Sep 2026), but the market is consolidating around SSLCommerz (breadth), aamarPay (SME speed/price), bKash/Nagad (wallet rails), and niche players (shurjoPay education, PayStation compliance). EPS sits in the "cheap setup" slot — a vulnerable position because setup fees are easy to undercut.

### 3.2 What competitors are actually doing

1. **Price disruption at the low end.** Moneybag's BDT 999 setup and PortPos's zero setup remove EPS's main headline advantage. aamarPay publishes lower wallet rates. The setup fee is becoming a customer-acquisition cost, not a profit center.
2. **Cross-border as the growth axis.** aamarPay's acquisition by Simpaisa (reported 75.3% stake; ~$1M investment; Bangladesh Bank NOC) is explicitly about cross-border payments. Simpaisa brings frontier-market acquiring, disbursement, and remittance rails. Expect more BD–Gulf/SEA corridor competition.
3. **Vertical depth.** shurjoPay owns education; SSLCommerz owns enterprise/EMI; bKash owns QR/merchant acquiring. Generic "we support all industries" pages are not a strategy.
4. **Developer experience as moat.** Global players (Stripe, Razorpay, Paystack, Xendit) win by making integration boring: docs, sandbox, SDKs, idempotency, webhooks, status pages. Bangladeshi gateways are still catching up; EPS's 2026 SDK push is a signal, but it is early.
5. **Embedded finance.** The next layer is not "accept a payment" but "run the business": invoicing, subscriptions, payouts, working capital, reconciliation, tax/VAT. Gateways that stop at checkout become commoditized.
6. **Wallet-native rails are eating checkout.** bKash's tokenized PG and 800k QR points mean many merchants can bypass aggregators for the wallet share. Aggregators must add value above the rail: orchestration, success-rate optimization, reconciliation, payouts.

### 3.3 Global benchmark: what "good" looks like

| Company | What they do well | Lesson for a BD entrant |
|---|---|---|
| **Stripe** | API design, docs, idempotency, webhooks, Radar fraud, Billing, Connect, global stablecoin rails | Developer experience is a product; make the first integration succeed in <30 minutes |
| **Razorpay** | Checkout UX, payment links, subscriptions, Route (split), Magic Checkout, capital | Bundle workflows, not just channels |
| **Paystack** | Transparent pricing, local methods, fast onboarding, developer community | Local rails + clarity beats feature count |
| **Xendit** | Southeast Asia local methods, invoicing, payouts, fast merchant onboarding | Emerging-market operators win on ops, not just API |
| **dLocal** | Cross-border local acquiring in 60+ markets | Cross-border is a product, not a feature |
| **Wise** | FX transparency, mid-market rate, fast settlements | Show the fee and the arrival time; opacity is the enemy |
| **Adyen** | Unified commerce, enterprise reliability, single platform | Enterprise trust is built on SLAs and incident transparency |

### 3.4 Blockchain-native benchmark (what is real in 2026)

- **Stripe/Bridge:** acquired Bridge for ~$1.1B (closed Feb 2025); USDC checkout with Shopify in 34 countries (June 2025); stablecoin financial accounts in 101 countries; Tempo payments chain mainnet March 2026; 1.5% stablecoin checkout fee.
- **Visa:** stablecoin settlement with issuers/acquirers across 10 chains; run rate >$25B/year (Oct 2026); tokenized-deposit and stablecoin payout pilots.
- **Mastercard:** acquired BVNK (up to $1.8B, completed Aug 2026) for stablecoin settlement/checkout; testing bank deposit tokens with J.P. Morgan.
- **J.P. Morgan Kinexys:** deposit tokens for institutional settlement.
- **SWIFT:** blockchain ledger for tokenized deposits with 17 banks (July 2026).
- **PayPal:** PYUSD; stablecoin-backed cards.
- **Circle:** USDC; IPO 2025; CCTP cross-chain transfers.

**Pattern:** the winning blockchain use cases are **settlement between institutions**, **cross-border payouts**, and **treasury** — not consumer "pay with crypto" checkout. The stablecoin is often invisible to the end customer. That is the model to study for Bangladesh, with the caveat that local law currently forbids it.

---

## 4. Blockchain reality check for Bangladesh

### 4.1 The legal position (as of December 2026)

- **Crypto is not legal tender and dealing is effectively prohibited.** Bangladesh Bank's FE Circular No. 24 (15 Sep 2022) and the consolidated FEPD circular of 29 Oct 2026 treat virtual assets/currencies as outside the Foreign Exchange Regulation Act, 1947; facilitating exchange, transfer, trading, or investment can be a cognizable offence with **up to 7 years' imprisonment**.
- **No VASP licensing regime, no stablecoin regime, no licensed crypto exchange.**
- **The National Blockchain Policy of Bangladesh 2026** (ICT Division, Jan 2026) promotes **permissioned/consortium blockchain** for government and enterprise use (land records, identity, procurement, education credentials), and explicitly leaves crypto trading to Bangladesh Bank and tokenized securities to BSEC. It proposes a **National Blockchain Infrastructure (NBI)** on a permissioned consortium model and a regulatory sandbox.
- **The Payment and Settlement Systems Act, 2024** and the draft **PSO Regulation 2025** govern payment operators. PSOs cannot issue e-money; settlement must run through a scheduled bank; draft rules require a Trust and Settlement Account and settlement within 5 working days.
- **National rails:** Bangla QR is mandatory at merchants since 1 July 2026 (963k merchants by end-2025; 46 banks, 7 MFS, 4 PSPs; instant settlement since Nov 2025; minimum MDR 1%). NPSB IBFT is instant. IIPS (Mojaloop-based) is targeted for mid-2027. Binimoy was discontinued.

### 4.2 What this means

A retail "pay with Bitcoin/USDT" app in Bangladesh is **not a viable product**; it is a legal risk. A "blockchain payment system" must therefore be one of:

1. **Permissioned settlement/audit ledger** among licensed institutions (PSO, banks, MFS, merchants). The ledger records obligations, proofs, and reconciliation; actual money moves on bank rails (RTGS/NPSB/BEFTN). This is compliant and genuinely useful.
2. **Programmable escrow / conditional payouts** for marketplaces and B2B trade, operated by a licensed entity with a bank partner. Smart contracts encode release conditions; the fiat leg stays in a Trust and Settlement Account.
3. **Tokenized deposits / wholesale settlement** in a regulatory sandbox with banks. This is a 12–24 month institutional play, not a startup MVP.
4. **Cross-border corridor** with licensed partners in both jurisdictions. The Bangladesh leg must use an Authorised Dealer bank / licensed PSP; the foreign leg may use a regulated stablecoin rail where legal (e.g., UAE, Singapore), but not in BD.

### 4.3 Where blockchain actually adds value (and where it doesn't)

**Adds value:**
- Shared, tamper-evident **settlement and reconciliation record** across PSP, bank, and merchant — fewer disputes, faster close, auditable.
- **Escrow and milestone releases** for marketplaces, B2B trade, construction, and services.
- **Programmable payouts** (split settlement, royalties, commissions) with an audit trail.
- **KYC attestations** shared across licensed institutions with consent (privacy-preserving).
- **Tokenized receivables/invoices** for financing — only with securities-law counsel (BSEC perimeter).
- **Cross-border settlement** between licensed institutions, reducing correspondent-bank friction.

**Does not add value (be honest):**
- Retail checkout speed/cost: a centralized ledger is faster and cheaper.
- Consumer chargeback protection: on-chain transfers are irreversible; cards are better for consumers.
- "Trustless" claims when one operator controls all nodes: that is a shared database with extra steps.
- Crypto acceptance in Bangladesh: illegal.
- Replacing bKash/Nagad/Bangla QR: the rails already work; build on top.

### 4.4 The compliant blockchain thesis

> **"A verifiable settlement layer for Bangladeshi commerce: permissioned, bank-partnered, and invisible to the shopper."**

Position it as **infrastructure**, not a coin:
- Every payment gets a ledger entry with a cryptographic proof.
- Every settlement batch is anchored on a permissioned chain; merchants and banks can verify their balances without trusting the operator's spreadsheet.
- Smart-contract escrow and split payouts sit on top for marketplaces and B2B.
- The regulator can be a read-only node / auditor.
- No public token, no custody of crypto, no retail speculation.

---

## 5. Improvement roadmap for an EPS-like product

### Phase 0 — Trust foundation (0–3 months, low cost, high impact)

1. **Publish the truth:** settlement tiers and cut-off times, fee schedule incl. VAT/chargeback/international, refund timelines, support SLA, status page, incident history.
2. **Fix the refund policy page:** remove placeholders, one timeline, worked examples, Bangla version, appeal path.
3. **Onboarding checklist before payment:** documents, approval criteria, rejection reasons, refund policy for the setup fee. Consider crediting the setup fee against volume.
4. **Security page:** PCI DSS scope, encryption, tokenization, bug bounty/security@, incident response.
5. **Case studies with numbers:** "reduced reconciliation time by X", "settlement T+0", "success rate +Y%".

### Phase 1 — Developer-first gateway (3–6 months)

1. **API v2:** API keys/OAuth2, idempotency keys, consistent error codes, OpenAPI 3.1, versioning, changelog, deprecation policy.
2. **Sandbox 2.0:** self-serve, test cards, simulated MFS success/fail/pending, time-travel settlement, webhook inspector.
3. **Webhooks:** signatures, retries with backoff, replay, delivery logs, dead-letter queue.
4. **Official SDKs:** TypeScript/Node, Python, PHP/Laravel, Flutter, React Native, Go; plugins for WooCommerce, Shopify, Magento, Odoo, WHMCS.
5. **Embedded checkout:** hosted + embedded + native mobile; saved methods/tokenization; Apple Pay/Google Pay where supported.
6. **Docs as a product:** quickstarts, runnable examples, Postman/Bruno collection, CLI, migration guides from SSLCommerz/aamarPay/EPS.

### Phase 2 — Settlement & treasury differentiator (3–9 months)

1. **T+0/T+1 settlement** for low-risk merchants; instant settlement priced as a premium.
2. **Real-time settlement ledger** with double-entry accounting; every state transition auditable.
3. **Auto-sweep and multi-bank routing**; settlement forecast dashboard; reserve transparency.
4. **Payouts API:** single, bulk, scheduled, split; salary/stipend disbursement; vendor payments.
5. **Reconciliation exports:** Tally, SAP, Xero, CSV, accounting webhooks.
6. **Blockchain anchor:** hash of each settlement batch written to a permissioned ledger; merchant/bank verifier portal. (This is the first blockchain feature — small, useful, compliant.)

### Phase 3 — Vertical workflows (6–12 months)

Pick 2–3, not 10:
- **Education:** fee collection, installments, scholarships, reconciliation, parent portal.
- **Healthcare:** appointments, deposits, insurance/EMI, refunds.
- **RMG/HR:** payroll, stipends, allowances, bulk payouts, compliance reports.
- **NGO:** donations, donor receipts, program disbursements, audit trail.
- **Marketplaces:** split payments, escrow, seller onboarding/KYC, payouts.
- **SaaS/global services:** subscriptions, invoicing, international cards, tax/VAT.

Each vertical bundle = checkout + invoicing + reconciliation + payouts + reporting + compliance. That is harder to copy than "we support bKash."

### Phase 4 — Embedded finance & blockchain network (9–18 months)

1. **Merchant working capital** with a bank/NBFI partner, underwritten on gateway cash flows.
2. **BNPL/EMI orchestration** across banks and wallets.
3. **Cross-border collections/payouts** with an AD bank and licensed partners (Gulf/SEA corridors).
4. **Permissioned consortium:** invite banks, MFS, PSOs, and large merchants as nodes; regulator read-only access; standardized settlement proofs.
5. **Smart-contract escrow** for marketplace/B2B; dispute resolution workflow; legal enforceability via contracts.
6. **Tokenized receivables** only after BSEC/securities counsel; likely a separate licensed entity.

### Phase 5 — Scale (18–24 months)

- White-label the stack to smaller PSOs/PSPs (B2B2B SaaS) — they need tech, you need distribution.
- Expand to Nepal/Pakistan/Sri Lanka? Only with local licensing and corridor partners; the "EPS" brand must change for global markets.
- Publish an annual **Payments Trust Report** (uptime, settlement times, success rates) — a category-defining trust move.

---

## 6. Strategic options (pick one primary wedge)

| Option | What it is | License need | Speed to market | Blockchain role | Best if |
|---|---|---|---|---|---|
| **A. Developer-first gateway** | Stripe/Razorpay-like checkout, subscriptions, links, payouts | PSO or partner PSO | Medium | Settlement proofs, not core | You can build product + get merchants |
| **B. Settlement & reconciliation OS** | B2B SaaS for PSOs, marketplaces, banks; shared ledger, escrow, payouts | None (software vendor) or partner | Fast | Core (permissioned ledger, escrow) | You want B2B, less regulatory burden |
| **C. Vertical payment OS** | Education/healthcare/RMG/NGO bundle | PSO or partner | Medium | Audit trail, escrow for fees | You have a vertical network |
| **D. Cross-border corridor** | BD–Gulf/SEA remittance & B2B payouts | AD bank + partners + BB approvals | Slow | Settlement/reconciliation between institutions | You have banking/remittance relationships |
| **E. White-label PSO-in-a-box** | Tech + compliance ops for licensed PSOs | None (sell to licensees) | Fast | Shared ledger, audit | You want to avoid consumer marketing |

**Recommendation for a small team:** Start with **B** or **E** as the wedge. Sell the settlement/ledger layer to licensed PSOs and marketplaces; prove the blockchain value in production with a bank partner; then expand into **A** once you have volume and a licence/partner. Avoid launching a consumer wallet — bKash/Nagad own that market.

---

## 7. Proposed MVP (if we build the app)

### 7.1 Scope (8–12 weeks for a credible demo/MVP)

**Merchant-facing**
- Sign-up, KYB upload, sandbox/live mode, API keys.
- Dashboard: payments, refunds, settlements, fees, disputes, payouts.
- Hosted checkout + payment links + invoices.
- Webhooks and API logs.
- Settlement forecast and reconciliation export.

**Platform**
- Double-entry ledger (Postgres) with idempotent state machine.
- Payment orchestration: card/MFS/bank adapters (mock + one sandbox rail).
- Fee engine, refunds, chargebacks, reserve/hold logic.
- Risk rules: velocity, amount limits, blocklists, 3DS simulation.
- Audit log; role-based access; 2FA.

**Blockchain (permissioned demo)**
- Hyperledger Fabric 2.5 (or a lightweight hash-chain service for the demo) with nodes for platform, merchant, bank/PSO, auditor.
- Anchor each settlement batch (Merkle root) on-chain; verifier page shows proof.
- Escrow smart contract for a marketplace demo: funds locked, released on delivery confirmation, refunded on dispute.
- No public token, no crypto custody.

**Ops/admin**
- Merchant approval queue, risk flags, settlement approval, manual adjustments with four-eyes approval.
- Incident/status page admin.

### 7.2 Suggested stack

- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind + shadcn/ui; merchant dashboard, checkout, docs.
- **Backend:** NestJS (or Fastify) + TypeScript; PostgreSQL + Prisma/Drizzle; Redis + BullMQ for jobs/webhooks; Zod validation; OpenAPI.
- **Ledger:** Postgres double-entry tables + append-only journal; outbox pattern; idempotency keys.
- **Blockchain:** Hyperledger Fabric 2.5 (Docker) for permissioned demo; or Polygon Amoy **testnet only** for a public-proof demo (never real funds).
- **Infra:** Docker Compose for local; Railway/Fly.io/AWS for deploy; GitHub Actions; Sentry; OpenTelemetry; status page.
- **Docs:** Mintlify or Docusaurus; OpenAPI-generated reference; Postman/Bruno collection.

### 7.3 What not to build in v1

- Consumer wallet/P2P.
- Crypto on-ramp/off-ramp.
- Real card acquiring (requires bank/PSP sponsorship).
- Multi-country licensing.
- Native mobile apps (responsive web first; Flutter later).

---

## 8. Metrics that matter

| Area | Metric | Target (first 12 months) |
|---|---|---|
| Reliability | Uptime / successful payment rate | 99.9% / >95% |
| Speed | Median integration time (sandbox → first live payment) | <1 day |
| Settlement | % merchants on T+0/T+1; settlement accuracy | >50% / 100% reconciled |
| Support | First response / resolution time | <15 min / <24h |
| Trust | Dispute rate; refund turnaround | <0.3% / <3 days |
| Growth | Activated merchants; monthly processed volume; net revenue retention | depende on segment |
| Blockchain | Settlement batches anchored; verification lookups; dispute reduction | 100% / weekly use / measurable |

---

## 9. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Regulatory (PSO/PSP, crypto, FX) | Partner with a licensed PSO/bank; legal counsel; sandbox; no public tokens; compliance officer |
| Bank/rail dependency | Multi-bank routing; contractual SLAs; failover; disclose partners |
| Fraud/chargebacks | 3DS, velocity rules, device fingerprinting, manual review, reserves |
| Blockchain complexity | Start with anchored proofs, not on-chain funds; permissioned Fabric; keep fiat ledger authoritative |
| Merchant trust | Transparent pricing/SLA, case studies, status page, security page |
| Price war | Compete on settlement speed, DX, vertical workflows, not setup fee |
| Key-person/team | Documented runbooks, managed services, staged hiring |

---

## 10. Open questions (need answers before building)

1. **Market:** Bangladesh only, Bangladesh + cross-border, or global demo/portfolio?
2. **Role:** merchant gateway, consumer wallet, B2B payouts/remittance, or infrastructure for licensed PSOs?
3. **Blockchain:** permissioned audit/settlement, escrow/programmable payouts, tokenized deposits/stablecoin (sandbox), or demo-only?
4. **Licence:** do you have a PSO/PSP licence or a bank/PSO partner? If not, are you willing to partner?
5. **Deliverable now:** strategy/architecture, clickable prototype, working MVP, or full production build?
6. **Stack:** TypeScript/Next.js, Flutter, Python, or no preference?
7. **Vertical:** education, healthcare, RMG/payroll, NGO, marketplace, SaaS, or horizontal?
8. **Timeline/budget:** weeks vs months; solo vs team.

---

## Sources

- EPS website: https://eps.com.bd/ ; about: https://www.eps.com.bd/about-us ; pricing: https://www.eps.com.bd/join-us/pricing ; features: https://www.eps.com.bd/features ; refund policy: https://eps.com.bd/return-refund-settlement-policy ; FAQ: https://eps.com.bd/help-support/faq
- EPS GitHub: https://github.com/EPS-PG ; Node SDK: https://github.com/EPS-PG/EPS_Nodejs ; Flutter: https://github.com/EPS-PG/EPS_Flutter
- Google Play: https://play.google.com/store/apps/details?id=bd.ossl.eps
- EcomBangla EPS review (Nov 2026): https://info.corp.com.bd/article.php?lang=en&slug=article-1793995371
- Deshiz gateway comparison (Oct 2026): https://deshiz.com/best-payment-gateways-bangladesh
- BengalCloud guide (Jul 2026): https://bengalcloud.com/best-payment-gateway-in-bangladesh
- Bangladesh Bank PSO/PSP list: https://www.bb.org.bd/en/index.php/financialsystems/paysystems
- Draft PSO Regulation 2025: https://www.bb.org.bd/aboutus/draftguinotification/guideline/PSO_Regulation.pdf
- TBS on PSO draft (Nov 2025): https://www.tbsnews.net/economy/banking/bb-issues-draft-regulation-payment-system-operators-sets-tk30-lakh-fine-merchant
- 11 licensed PSOs (TBS, Sep 2026): https://www.tbsnews.net/bangladesh/22-unlicensed-payment-platforms-run-risky-transactions-cenbank-seeks-shutdown-1555741
- Crypto prohibition: https://www.bb.org.bd/mediaroom/circulars/fepd/sep152022fepd24e.pdf ; consolidated Oct 2026: https://www.bb.org.bd/mediaroom/circulars/fepd-2/oct292026fepd-209e.pdf
- National Blockchain Policy 2026: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-ictd/2026/0/cf2427a1-8b05-4d77-9903-9d3d6a007b69.pdf
- Bangla QR / market data: https://www.norbr.com/payworldtour/payment-methods-in-bangladesh
- IIPS/Mojaloop: https://www.tbsnews.net/economy/pri-proposes-inclusive-system-unify-digital-payments-cut-remittance-costs-1496306
- aamarPay/Simpaisa: https://www.dhakatribune.com/business/405488/simpaisa-acquires-aamarpay-invests-1m-to-expand ; https://www.tbsnews.net/economy/corporates/aamarpay-secures-foreign-investment-simpaisa-1385946
- Stripe stablecoin: https://docs.stripe.com/payments/stablecoin-payments ; Visa/Mastercard blockchain: https://university.cex.io/payment-companies-blockchain-cross-border-payments/
- Shopify's European EPS: https://help.shopify.com/en/manual/payments/shopify-payments/local-payment-methods/eps

> **Disclaimer:** This is a product/strategy analysis, not legal, tax, or investment advice. Licensing, crypto, FX, and data-protection rules must be confirmed with Bangladesh Bank and qualified counsel.
