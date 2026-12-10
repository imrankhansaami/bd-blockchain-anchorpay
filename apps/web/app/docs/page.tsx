import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Braces,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Landmark,
  Link2,
  LockKeyhole,
  Plug,
  QrCode,
  Repeat,
  ShieldCheck,
  Webhook,
} from "lucide-react";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { CodeBlock } from "@/components/marketing/code-block";
import { CodeTabs } from "@/components/marketing/code-tabs";

const nav = [
  ["overview", "Overview"],
  ["auth", "Authentication"],
  ["payments", "Payments"],
  ["checkout", "Checkout"],
  ["channels", "Channels & EMI"],
  ["payment-links", "Payment links"],
  ["invoices", "Invoices"],
  ["subscriptions", "Subscriptions"],
  ["settlements", "Settlements"],
  ["proofs", "Proofs"],
  ["escrow", "Escrow"],
  ["webhooks", "Webhooks"],
  ["errors", "Errors"],
  ["test-data", "Test data"],
  ["sdks", "SDKs"],
  ["plugins", "Plugins & SDKs"],
];

export const metadata = {
  title: "Developers",
  description:
    "BD Blockchain AnchorPay API reference: payments, settlements, Merkle proofs, escrow and webhooks.",
};

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav />
      <main>
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(16,185,129,0.16),transparent_60%)]" />
          <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] text-emerald-200">
                  <BookOpen className="h-3.5 w-3.5" /> API v1 · Sandbox
                </span>
                <h1 className="mt-5 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  Build on settlement
                  <br />
                  <span className="text-gradient-light">you can verify.</span>
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-white/55">
                  One API for cards, MFS and bank. A double-entry ledger underneath. A Merkle
                  proof for every settlement batch.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/register" className="btn btn-primary btn-sm gap-1.5">
                  Create sandbox account <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/verify" className="btn btn-outline btn-sm border-white/15 text-white">
                  Verify a proof
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[210px_1fr] lg:py-14">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-base-content/35">
                Reference
              </p>
              <nav className="mt-2 space-y-0.5">
                {nav.map(([id, label]) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-[11px] text-base-content/50 transition hover:bg-base-100 hover:text-teal-800"
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <div className="mt-5 rounded-xl border border-base-300 bg-base-100 p-3">
                <p className="text-[10px] font-semibold">Base URL</p>
                <p className="mono mt-1 break-all text-[9.5px] text-base-content/50">
                  http://localhost:3000/api/v1
                </p>
                <p className="mt-2 text-[9px] leading-4 text-base-content/35">
                  In production: https://api.bdblockchainanchorpay.dev/v1
                </p>
              </div>
            </div>
          </aside>

          <div className="min-w-0 space-y-12">
            <section id="overview" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <Braces className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Overview</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                The API is JSON over HTTPS. Amounts are integer minor units (poisha for BDT).
                Every mutating request accepts an <code className="mono text-[11px]">Idempotency-Key</code>.
                The sandbox is self-serve and behaves like production for success, decline and
                pending states.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  [KeyRound, "Scoped keys", "Read/write scopes, rotation, revocation"],
                  [Landmark, "Settlement ledger", "Balanced journal + bank payout batch"],
                  [ShieldCheck, "Merkle proofs", "Anchored batch root, browser-verifiable"],
                ].map(([Icon, title, body]) => {
                  const IconComponent = Icon as typeof KeyRound;
                  return (
                    <div key={String(title)} className="rounded-xl border border-base-300 bg-base-100 p-4">
                      <IconComponent className="h-4 w-4 text-teal-700" />
                      <p className="mt-2 text-[11px] font-semibold">{String(title)}</p>
                      <p className="mt-1 text-[10px] leading-5 text-base-content/40">{String(body)}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section id="auth" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Authentication</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                Create a key in <Link href="/dashboard/developers" className="text-teal-700 underline-offset-2 hover:underline">Developers → API keys</Link>.
                Send it as <code className="mono text-[11px]">X-API-Key</code> or a Bearer token.
                The full secret is shown once.
              </p>
              <CodeBlock
                className="mt-3"
                filename="Authentication"
                code={`# Header form
curl https://api.bdblockchainanchorpay.dev/v1/payments \\
  -H "X-API-Key: sk_test_..." \\
  -H "Content-Type: application/json"

# Bearer form
curl https://api.bdblockchainanchorpay.dev/v1/payments \\
  -H "Authorization: Bearer sk_test_..."`}
              />
            </section>

            <section id="payments" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Create a payment</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                Returns a hosted checkout URL. Use your own order reference; it must be unique
                per merchant. Retries with the same <code className="mono text-[11px]">Idempotency-Key</code>{" "}
                and body return the original response.
              </p>
              <CodeTabs className="mt-3" />
              <div className="mt-3 rounded-xl border border-base-300 bg-base-100 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-base-content/35">
                  Response
                </p>
                <pre className="mono mt-2 overflow-x-auto text-[10.5px] leading-5 text-base-content/60">
{`{
  "id": "b4436f85-...",
  "reference": "ORD-1042",
  "amount_minor": 480000,
  "fee_minor": 10560,
  "net_minor": 469440,
  "status": "created",
  "checkout_url": "https://bdblockchainanchorpay.dev/checkout/..."
}`}
                </pre>
              </div>
            </section>

            <section id="checkout" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Checkout & payment methods</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                The hosted checkout carries the store brand and supports:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["card", "card_intl", "mfs_bkash", "mfs_nagad", "mfs_rocket", "bank"].map((method) => (
                  <span key={method} className="rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-[10px] mono">
                    {method}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm leading-7 text-base-content/60">
                After payment, verify the transaction server-side before fulfilling. Do not rely
                on the browser redirect alone.
              </p>
              <CodeBlock
                className="mt-3"
                filename="Verify a payment"
                code={`curl https://api.bdblockchainanchorpay.dev/v1/payments/{payment_id} \\
  -H "X-API-Key: sk_test_..."

# Only fulfill when status is "captured".`}
              />
            </section>

            <section id="settlements" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Settlements</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                A settlement groups eligible captured payments into one bank payout. The API
                returns a batch with a Merkle root; a permissioned-chain anchor is attempted. If
                the chain is unavailable, the batch is marked failed and can be re-anchored by
                operations.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                  <CreditCard className="h-4 w-4 text-teal-700" />
                  <p className="mt-2 text-[11px] font-semibold">T+0 / T+1 / T+2</p>
                  <p className="mt-1 text-[10px] leading-5 text-base-content/40">
                    Risk-based eligibility. The cutoff is enforced server-side.
                  </p>
                </div>
                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                  <Landmark className="h-4 w-4 text-teal-700" />
                  <p className="mt-2 text-[11px] font-semibold">Bank payout reference</p>
                  <p className="mt-1 text-[10px] leading-5 text-base-content/40">
                    Ops marks the batch paid after the bank transfer; the reference is recorded.
                  </p>
                </div>
              </div>
              <CodeBlock
                className="mt-3"
                filename="Create a T+0 batch"
                code={`curl -X POST https://api.bdblockchainanchorpay.dev/v1/settlements \\
  -H "X-API-Key: sk_test_..." \\
  -H "Content-Type: application/json" \\
  -d '{"speed":"t0"}'`}
              />
            </section>

            <section id="proofs" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Merkle proofs</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                Each settlement item has a leaf. The leaf commits to the payment ID, merchant ID,
                gross, fee, net and currency. A proof path recomputes the batch root.
              </p>
              <CodeBlock
                className="mt-3"
                filename="Get a proof"
                code={`curl https://api.bdblockchainanchorpay.dev/v1/settlements/{settlement_id}/proof/{payment_id} \\
  -H "X-API-Key: sk_test_..."

{
  "merkle_root": "0x8f3a...",
  "leaf": "0x4d2e...",
  "proof": ["0x7b1f...", "0x2a9d..."],
  "chain_mode": "rpc",
  "verified_onchain": true
}`}
              />
              <p className="mt-3 text-sm leading-7 text-base-content/60">
                The public verifier at <Link href="/verify" className="text-teal-700 underline-offset-2 hover:underline">/verify</Link>{" "}
                recomputes the root in the browser. No API key required.
              </p>
            </section>

            <section id="escrow" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Marketplace escrow</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                Create an escrow for an order, then release or refund. The on-chain contract
                mirrors the fiat trust account and enforces the release time. A dispute moves the
                escrow to an arbiter.
              </p>
              <CodeBlock
                className="mt-3"
                filename="Create escrow"
                code={`curl -X POST https://api.bdblockchainanchorpay.dev/v1/escrows \\
  -H "X-API-Key: sk_test_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "order_id": "ESC-1050",
    "buyer_name": "Ayesha Rahman",
    "seller_name": "Dhaka Craft",
    "amount_minor": 1250000,
    "fee_minor": 25000,
    "release_after_hours": 72
  }'`}
              />
            </section>

            <section id="webhooks" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Webhooks</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                Events are signed with HMAC-SHA256 over the raw body. Compare in constant time.
                Deliveries retry with exponential backoff and can be replayed.
              </p>
              <CodeBlock
                className="mt-3"
                filename="Node verification"
                code={`import crypto from "node:crypto";

function verify(rawBody, signature, secret) {
  const expected = "sha256=" + crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}`}
              />
              <p className="mt-3 text-sm leading-7 text-base-content/60">
                Events: <code className="mono text-[11px]">payment.captured</code>,{" "}
                <code className="mono text-[11px]">payment.refunded</code>,{" "}
                <code className="mono text-[11px]">settlement.anchored</code>,{" "}
                <code className="mono text-[11px]">escrow.released</code>.
              </p>
            </section>

            <section id="errors" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Errors</h2>
              <div className="mt-3 overflow-hidden rounded-xl border border-base-300 bg-base-100">
                <table className="table table-sm">
                  <thead>
                    <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                      <th>Status</th>
                      <th>Code</th>
                      <th>Meaning</th>
                    </tr>
                  </thead>
                  <tbody className="text-[10.5px]">
                    {[
                      ["400", "no_eligible_payments", "Nothing to settle at that speed"],
                      ["401", "unauthorized", "Missing or invalid key"],
                      ["403", "forbidden", "Key lacks the required scope"],
                      ["409", "conflict", "Duplicate reference or reused idempotency key"],
                      ["410", "expired", "Checkout session expired"],
                      ["422", "validation_error", "Invalid amount, method or field"],
                      ["502", "chain_error", "Chain anchor failed; ops can retry"],
                    ].map(([status, code, meaning]) => (
                      <tr key={`${status}-${code}`}>
                        <td className="mono">{status}</td>
                        <td className="mono text-[9.5px]">{code}</td>
                        <td className="text-base-content/55">{meaning}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="test-data" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">Test data</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-base-content/35">
                    Cards
                  </p>
                  <div className="mt-2 space-y-1.5 text-[10.5px]">
                    <div className="flex justify-between gap-2"><span>Success</span><span className="mono">4242 4242 4242 4242</span></div>
                    <div className="flex justify-between gap-2"><span>Decline</span><span className="mono">4000 0000 0000 0002</span></div>
                    <div className="flex justify-between gap-2"><span>Insufficient</span><span className="mono">4000 0000 0000 9995</span></div>
                  </div>
                </div>
                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-base-content/35">
                    Wallets
                  </p>
                  <div className="mt-2 space-y-1.5 text-[10.5px]">
                    <div className="flex justify-between gap-2"><span>Success</span><span className="mono">01700000000</span></div>
                    <div className="flex justify-between gap-2"><span>Pending</span><span className="mono">01800000000</span></div>
                    <div className="flex justify-between gap-2"><span>Decline</span><span className="mono">01700000001</span></div>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] leading-5 text-amber-900/70">
                <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Sandbox only. No real card data, wallet PINs or funds are used. Live acquiring
                requires a bank/PSP sponsor and PCI DSS validation.
              </div>
            </section>

            <section id="sdks" className="scroll-mt-24">
              <h2 className="text-lg font-semibold tracking-tight">SDKs & examples</h2>
              <p className="mt-2 text-sm leading-7 text-base-content/60">
                TypeScript and Python SDKs are included in this repository. Both wrap the same
                REST API and keep idempotency explicit.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[
                  ["TypeScript", "packages/sdk-js", "Typed payments, refunds, settlements"],
                  ["Python", "packages/sdk-python", "Sync client with typed models"],
                ].map(([name, path, description]) => (
                  <div key={name} className="rounded-xl border border-base-300 bg-base-100 p-4">
                    <p className="text-[11px] font-semibold">{name}</p>
                    <p className="mono mt-1 text-[9.5px] text-base-content/35">{path}</p>
                    <p className="mt-1 text-[10px] leading-5 text-base-content/45">{description}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/dashboard/developers" className="btn btn-primary btn-sm">
                  Get an API key
                </Link>
                <Link href="/status" className="btn btn-outline btn-sm gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> System status
                </Link>
              </div>
            </section>

            <section id="channels" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Channels & EMI</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                The production connector model covers 33+ channels: cards, 10 mobile banking
                brands, 10 internet banking brands, 4 wallets, EMI from 30+ banks and Bangla QR.
                The sandbox exposes card, MFS, bank and QR flows; EMI is a front-end preview until
                bank acquiring is connected.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {[
                  [CreditCard, "Cards", "Visa, Mastercard, Amex, UnionPay, Diners, Nexus, Q-Cash"],
                  [QrCode, "Bangla QR", "One QR for cards, MFS and internet banking at the counter or on delivery"],
                  [Landmark, "Bank & MFS", "bKash, Nagad, Rocket, Upay, Tap, Pathao Pay and 10+ banks"],
                  [Repeat, "EMI", "3–24 month plans from 30+ banks; final plan set by the issuing bank"],
                ].map(([Icon, title, body]) => {
                  const IconComponent = Icon as typeof CreditCard;
                  return (
                    <div key={String(title)} className="rounded-xl border border-base-300 bg-base-100 p-4">
                      <IconComponent className="h-4 w-4 text-teal-700" />
                      <p className="mt-2 text-[11px] font-semibold">{String(title)}</p>
                      <p className="mt-1 text-[10px] leading-5 text-base-content/45">{String(body)}</p>
                    </div>
                  );
                })}
              </div>
              <Link href="/#payment-methods" className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-medium text-teal-700">
                Explore methods and the EMI calculator <ArrowUpRight className="h-3 w-3" />
              </Link>
            </section>

            <section id="payment-links" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Payment links</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                Create a link from the dashboard, share it over WhatsApp, SMS, email or a chat bot,
                and let the customer choose a method. Fixed amount or pay-what-you-want, with
                multi-currency and payment notifications.
              </p>
              <ul className="mt-3 grid gap-2 text-[11px] text-base-content/55 sm:grid-cols-3">
                {["No-code collection", "Fixed or customer-entered amount", "Track every link in one place"].map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <section id="invoices" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Invoices</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                Send a branded invoice by email or SMS with a hosted checkout link. Accept partial
                payments, tips and reminders, and keep the billing history alongside the payment
                timeline.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/invoice/demo" className="btn btn-primary btn-sm gap-1.5">
                  Open the invoice demo <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-base-300 bg-base-100 px-3 py-1.5 text-[10px] text-base-content/45">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Partial payments · tips · reminders
                </span>
              </div>
            </section>

            <section id="subscriptions" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Subscriptions</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                Recurring billing for SaaS, gyms, schools and membership businesses. Tokenized
                cards, scheduled charges and retry rules are partner-dependent; the ledger records
                each attempt and the settlement batch includes the captured cycle.
              </p>
              <div className="mt-3 grid gap-2 text-[11px] text-base-content/55 sm:grid-cols-3">
                {["Tokenized cards", "Scheduled charges", "Dunning & retries"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> {item}
                  </span>
                ))}
              </div>
            </section>

            <section id="plugins" className="scroll-mt-24">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-teal-700" />
                <h2 className="text-lg font-semibold tracking-tight">Plugins & SDKs</h2>
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-base-content/60">
                Reference adapters and SDKs keep the integration surface small: one REST contract,
                one idempotency model and one signed-webhook format across platforms.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[
                  "WordPress / WooCommerce",
                  "Shopify",
                  "Magento",
                  "OpenCart",
                  "PrestaShop",
                  "Odoo",
                  "Android SDK",
                  "iOS SDK",
                  "React Native",
                  "REST API",
                ].map((item) => (
                  <span key={item} className="rounded-lg border border-base-300 bg-base-100 px-2.5 py-1.5 text-[10px] font-medium text-base-content/55">
                    {item}
                  </span>
                ))}
              </div>
            </section>

            <div className="flex items-start gap-2 rounded-xl border border-base-300 bg-base-100 p-4 text-[10.5px] leading-5 text-base-content/45">
              <Webhook className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
              This BD Blockchain AnchorPay reference implementation is not a licensed payment service. Live operation
              requires a Bangladesh Bank PSO/PSP licence or licensed partner, bank/MFS agreements
              and PCI DSS validation. Crypto is not accepted or settled.
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
