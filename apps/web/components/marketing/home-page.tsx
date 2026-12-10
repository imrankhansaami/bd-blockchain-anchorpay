import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  Check,
  ChevronRight,
  Code2,
  FileCheck2,
  Fingerprint,
  Gauge,
  Globe2,
  Landmark,
  Layers3,
  LockKeyhole,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Waypoints,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Hero } from "@/components/marketing/hero";
import { CodeTabs } from "@/components/marketing/code-tabs";
import { Corridors } from "@/components/marketing/corridors";
import { PaymentMethods } from "@/components/marketing/payment-methods";
import { Lottie } from "@/components/lottie";
import { AmbientVideo } from "@/components/motion/ambient-video";
import { LazyProofLattice } from "@/components/motion/lazy-proof-lattice";
import { SettlementFlow } from "@/components/motion/settlement-flow";
import { assetPath } from "@/lib/base-path";
import { isStaticDemo } from "@/lib/static-demo";
import { Parallax, Reveal, Stagger, StaggerItem, TiltCard } from "@/components/motion/reveal";

const rails = ["VISA", "Mastercard", "AMERICAN EXPRESS", "bKash", "Nagad", "Rocket", "City Bank", "IBBL"];

const problems = [
  {
    icon: Gauge,
    number: "01",
    title: "Settlement is opaque",
    body: "Merchants chase spreadsheets and bank-working-day cycles. The dashboard says “pending” and nobody can prove which batch a payment belongs to.",
  },
  {
    icon: Code2,
    number: "02",
    title: "Integration is a tax",
    body: "Password + hash APIs, thin sandboxes and webhook gaps turn a two-hour integration into a two-week project. Developers route around you.",
  },
  {
    icon: Waypoints,
    number: "03",
    title: "No shared truth",
    body: "The PSP, the bank and the merchant each keep a different record. Disputes become archaeology, and reconciliation becomes a monthly argument.",
  },
];

const features = [
  {
    icon: Zap,
    title: "Settlement at your speed",
    body: "T+0 for low-risk merchants, T+1 standard, T+2 for high-risk categories. Auto-sweep and a live settlement forecast, not a support ticket.",
  },
  {
    icon: Layers3,
    title: "Double-entry, by default",
    body: "Every capture, refund, escrow release and payout posts a balanced journal. Your books reconcile to the payment, not to a CSV.",
  },
  {
    icon: ShieldCheck,
    title: "Proofs, not promises",
    body: "Each settlement batch gets a Merkle root anchored on a permissioned chain. Merchants, banks and auditors can verify without exposing customer data.",
  },
  {
    icon: LockKeyhole,
    title: "Marketplace escrow",
    body: "Fund an order, release on delivery, dispute with evidence. Smart-contract rules mirror the fiat trust account — no public token, no crypto risk.",
  },
  {
    icon: Globe2,
    title: "Cross-border corridors",
    body: "Quote BDT to USD, AED, SGD or EUR with the fee and arrival time shown up front. Built for an AD bank or licensed corridor partner.",
  },
  {
    icon: Fingerprint,
    title: "Risk that explains itself",
    body: "Velocity, value, disposable email and method signals produce a score plus human-readable flags. Review only what deserves review.",
  },
  {
    icon: RefreshCw,
    title: "Reconciliation that closes",
    body: "Export to Tally, Xero or SAP, or stream ledger events. Daily close becomes a check, not a hunt.",
  },
  {
    icon: ReceiptText,
    title: "Receipts for everything",
    body: "Payment events, webhook deliveries, audit logs and settlement proofs share one timeline. Every state change has an actor and a timestamp.",
  },
];

const pricing = [
  {
    name: "Launch",
    tagline: "For your first store",
    price: "৳0",
    priceSuffix: "setup",
    featured: false,
    features: [
      "2.2% cards · 2.0% MFS",
      "T+1 settlement",
      "1 store · 1 API key",
      "Hosted checkout + payment links",
      "Email support",
    ],
    cta: "Start in sandbox",
  },
  {
    name: "Growth",
    tagline: "For marketplaces that scale",
    price: "2.0%",
    priceSuffix: "cards",
    featured: true,
    features: [
      "2.0% cards · 1.8% MFS",
      "T+0 eligible settlement",
      "5 stores · unlimited keys",
      "Marketplace escrow",
      "Signed webhooks + ledger exports",
      "Priority support",
    ],
    cta: "Start in sandbox",
  },
  {
    name: "Enterprise",
    tagline: "For banks, PSOs and large sellers",
    price: "Custom",
    priceSuffix: "commercials",
    featured: false,
    features: [
      "Dedicated bank / MFS rails",
      "Cross-border corridors",
      "Custom settlement SLAs",
      "Permissioned chain nodes",
      "Onboarding + compliance support",
      "99.95% uptime target",
    ],
    cta: "Talk to us",
  },
];

const faqs = [
  {
    q: "Is BD Blockchain AnchorPay a licensed payment service?",
    a: "This build is a production-grade reference implementation. Live payment services require a Bangladesh Bank PSO/PSP licence or a licensed partner, bank and MFS agreements, and PCI DSS validation. The architecture is designed for that operating model.",
  },
  {
    q: "Is this crypto?",
    a: "No. BD Blockchain AnchorPay does not accept, hold or settle crypto. It uses a permissioned chain to anchor settlement proofs and marketplace escrow state. Public tokens and stablecoins are outside the Bangladesh regulatory perimeter.",
  },
  {
    q: "Can I accept real cards today?",
    a: "In sandbox, yes — use the test cards shown at checkout. Live acquiring requires a bank/PSP sponsor and acquirer certification. The adapter interface is where the partner integration drops in.",
  },
  {
    q: "How does T+0 settlement work?",
    a: "Eligible merchants get a risk-based limit and a reserve. Captured payments become available immediately, while the ledger still posts a bank payout batch and anchors its Merkle root. Higher-risk merchants stay on T+1 or T+2.",
  },
  {
    q: "What happens in a dispute?",
    a: "Card disputes follow the scheme chargeback flow. Marketplace escrow disputes are held by the platform; an authorised arbiter releases to the seller or refunds the buyer, and the decision is recorded on-chain.",
  },
  {
    q: "Can I use it for cross-border payouts?",
    a: "Yes, with an Authorised Dealer bank or licensed corridor partner. The dashboard produces a quote and a compliance checklist; the live FX leg is partner-dependent and requires Bangladesh Bank approval.",
  },
];

export function HomePage({ locale = "en" }: { locale?: "en" | "bn" }) {
  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav locale={locale} />

      <main>
        <Hero />

        {/* Rails */}
        <section className="border-b border-base-300 bg-base-100">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between">
            <p className="shrink-0 text-xs font-medium uppercase tracking-[0.16em] text-base-content/40">
              Built on rails your customers already trust
            </p>
            <div className="marquee relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <div className="animate-marquee flex w-max items-center gap-8 py-1">
                {[...rails, ...rails].map((rail, index) => (
                  <span
                    key={`${rail}-${index}`}
                    className="inline-flex items-center gap-8 whitespace-nowrap text-[11px] font-semibold tracking-wide text-base-content/45"
                  >
                    {rail}
                    <span className="h-1 w-1 rounded-full bg-teal-600/30" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Problem */}
        <section id="about" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                The gap
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                Payments move fast.
                <br />
                Proof doesn&apos;t.
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-base-content/60">
                Bangladesh&apos;s digital payment volume is growing faster than the back office
                behind it. Merchants get a checkout, then spend the next month reconciling it.
              </p>
              <div className="mt-7 rounded-2xl border border-teal-700/15 bg-teal-700/[0.04] p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-teal-800">
                  <Sparkles className="h-4 w-4" /> The BD Blockchain AnchorPay thesis
                </div>
                <p className="mt-2 text-sm leading-6 text-base-content/65">
                  Treat settlement as a product, not a batch job. Give every batch a
                  cryptographic receipt. Then let developers build on it.
                </p>
              </div>
            </Reveal>

            <Stagger className="grid gap-4 sm:grid-cols-3">
              {problems.map((problem) => (
                <StaggerItem key={problem.number} className="h-full">
                  <div className="card-lift h-full rounded-2xl border border-base-300 bg-base-100 p-5">
                    <div className="flex items-center justify-between">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700">
                        <problem.icon className="h-5 w-5" />
                      </span>
                      <span className="mono text-[10px] text-base-content/25">
                        {problem.number}
                      </span>
                    </div>
                    <h3 className="mt-5 text-sm font-semibold">{problem.title}</h3>
                    <p className="mt-2 text-[12.5px] leading-6 text-base-content/55">
                      {problem.body}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Features bento */}
        <section id="features" className="border-y border-base-300 bg-base-100">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <Reveal>
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                  The platform
                </p>
                <h2 className="mt-3 max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                  A payment gateway with a back office that closes.
                </h2>
              </div>
              <Link
                href="/docs"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
              >
                Read the docs <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            </Reveal>

            <Reveal delay={0.08}>
            <div className="mt-10 grid gap-4 lg:grid-cols-3">
              {/* Speed */}
              <div className="card-lift relative overflow-hidden rounded-3xl border border-base-300 bg-gradient-to-br from-teal-700 to-emerald-700 p-6 text-white lg:col-span-2">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
                <div className="relative">
                  <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-100/80">
                    <Zap className="h-3.5 w-3.5" /> Settlement
                  </div>
                  <h3 className="mt-3 max-w-lg text-2xl font-semibold tracking-[-0.02em]">
                    Settlement at the speed your cash flow needs.
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-emerald-50/70">
                    T+0 for eligible merchants, T+1 as the default, T+2 for high-risk
                    categories. Every batch is a bank payout and an on-chain anchor.
                  </p>
                  <div className="mt-6 grid gap-2 sm:grid-cols-3">
                    {[
                      ["T+0", "Risk-based instant"],
                      ["T+1", "Standard next day"],
                      ["T+2", "High-risk / reserve"],
                    ].map(([speed, label], index) => (
                      <div
                        key={speed}
                        className={cn(
                          "rounded-xl border p-3",
                          index === 0
                            ? "border-lime-300/40 bg-lime-300/15"
                            : "border-white/15 bg-white/5",
                        )}
                      >
                        <p className="text-lg font-semibold">{speed}</p>
                        <p className="text-[10px] text-emerald-50/60">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center gap-2 text-[11px] text-emerald-100/70">
                    <ShieldCheck className="h-4 w-4" />
                    Reserve and velocity rules are enforced by the ledger, not a spreadsheet.
                  </div>
                </div>
              </div>

              {/* Ledger */}
              <div className="card-lift rounded-3xl border border-base-300 bg-base-100 p-6">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-base-content/40">
                  <Layers3 className="h-3.5 w-3.5" /> Ledger
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">Double-entry, by default</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-base-content/55">
                  A balanced journal for every capture, refund, escrow release and payout.
                </p>
                <div className="mt-5 overflow-hidden rounded-xl border border-base-200">
                  {[
                    ["Cash", "Debit", "৳4,800.00"],
                    ["Merchant payable", "Credit", "৳4,694.40"],
                    ["Fee revenue", "Credit", "৳105.60"],
                  ].map(([account, direction, amount], index) => (
                    <div
                      key={account}
                      className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2.5 text-[10.5px]",
                        index > 0 && "border-t border-base-200",
                      )}
                    >
                      <span className="font-medium">{account}</span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[9px] font-medium",
                          direction === "Debit"
                            ? "bg-teal-50 text-teal-700"
                            : "bg-emerald-50 text-emerald-700",
                        )}
                      >
                        {direction}
                      </span>
                      <span className="mono text-base-content/60">{amount}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-base-content/40">
                  <span>Debits = Credits</span>
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check className="h-3 w-3" /> Balanced
                  </span>
                </div>
              </div>

              {/* Escrow */}
              <div className="card-lift rounded-3xl border border-base-300 bg-base-100 p-6">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-base-content/40">
                  <LockKeyhole className="h-3.5 w-3.5" /> Escrow
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">Marketplace escrow</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-base-content/55">
                  Hold buyer funds, release on delivery, refund on dispute.
                </p>
                <div className="mt-5 space-y-2">
                  {[
                    ["Order funded", "Buyer → escrow", "done"],
                    ["Delivery confirmed", "Release rule", "done"],
                    ["Seller payable", "Escrow → merchant", "next"],
                  ].map(([title, subtitle, state], index) => (
                    <div key={title} className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px]",
                          state === "done"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-base-200 text-base-content/40",
                        )}
                      >
                        {state === "done" ? <Check className="h-3 w-3" /> : index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium">{title}</p>
                        <p className="text-[9.5px] text-base-content/40">{subtitle}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Proof */}
              <div className="card-lift rounded-3xl border border-base-300 bg-base-100 p-6">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-base-content/40">
                  <ShieldCheck className="h-3.5 w-3.5" /> Proof
                </div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">A receipt for the batch</h3>
                <p className="mt-1.5 text-[12.5px] leading-6 text-base-content/55">
                  A Merkle root anchors the batch. Individual payments stay private.
                </p>
                <div className="mt-5 rounded-xl bg-ink p-3.5 text-emerald-200/80">
                  <p className="text-[9px] uppercase tracking-wider text-white/30">Merkle root</p>
                  <p className="mono mt-1 break-all text-[10px]">0x8f3a…c21d</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[9px] text-white/30">Batch 2026-12-09</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] text-emerald-300">
                      <Check className="h-2.5 w-2.5" /> anchored
                    </span>
                  </div>
                </div>
                <Link
                  href="/verify"
                  className="mt-3 inline-flex items-center gap-1 text-[10.5px] font-medium text-teal-700 hover:text-teal-800"
                >
                  Verify a proof <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {/* API */}
              <div className="card-lift rounded-3xl border border-base-300 bg-base-100 p-6 lg:col-span-2">
                <div className="grid gap-6 sm:grid-cols-[1fr_1.1fr] sm:items-center">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-base-content/40">
                      <Code2 className="h-3.5 w-3.5" /> Developers
                    </div>
                    <h3 className="mt-3 text-xl font-semibold tracking-tight">
                      The API you wish your gateway had.
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-6 text-base-content/55">
                      Idempotency keys, signed webhooks, replay, typed errors and a sandbox
                      that behaves like production.
                    </p>
                    <ul className="mt-4 space-y-2">
                      {[
                        "One integration for cards, MFS and bank",
                        "Sandbox test cards + simulated pending",
                        "Webhook signatures, retries and replay",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[11.5px] text-base-content/60">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-base-200 bg-[#0a1412] p-3.5 text-emerald-100/80">
                    <p className="mono text-[10px] text-white/35">POST /v1/payments</p>
                    <pre className="mono mt-2 overflow-x-auto text-[9.5px] leading-5 text-emerald-100/70">
{`{
  "reference": "ORD-1042",
  "amount_minor": 480000,
  "currency": "BDT",
  "description": "Handwoven saree"
}`}
                    </pre>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
                      <span className="text-[9px] text-white/30">201 Created</span>
                      <span className="text-[9px] text-emerald-300">checkout_url</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Remaining small cards */}
              {features.slice(4).map((feature) => (
                <div
                  key={feature.title}
                  className="card-lift rounded-3xl border border-base-300 bg-base-100 p-6"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700">
                    <feature.icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-base-content/55">{feature.body}</p>
                </div>
              ))}
            </div>
            </Reveal>
          </div>
        </section>

        <PaymentMethods />

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                Three steps from order to proof.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-7 text-base-content/60">
                Integrate once. The checkout handles the customer, the ledger handles the
                money, and the chain anchors the proof.
              </p>

              <div className="mt-8 space-y-0">
                {[
                  {
                    step: "01",
                    title: "Create a payment",
                    body: "POST /v1/payments or generate a link from the dashboard. You get a hosted checkout URL back in milliseconds.",
                  },
                  {
                    step: "2",
                    title: "Customer pays",
                    body: "Card, bKash, Nagad, Rocket or internet banking on a checkout that carries your brand, not ours.",
                  },
                  {
                    step: "3",
                    title: "Settle & anchor",
                    body: "The ledger posts a balanced journal, the bank payout batch is created, and its Merkle root is anchored for verification.",
                  },
                ].map((item, index) => (
                  <div key={item.step} className="relative flex gap-4 pb-8 last:pb-0">
                    {index < 2 ? (
                      <span className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-px bg-base-300" />
                    ) : null}
                    <span className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-teal-700/20 bg-teal-50 text-[11px] font-semibold text-teal-800">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <p className="mt-1 max-w-md text-[12.5px] leading-6 text-base-content/55">
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.12}>
            <div className="relative">
              <div className="absolute -inset-5 rounded-[32px] bg-teal-700/[0.06]" />
              <div className="relative overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-soft">
                <div className="flex items-center justify-between border-b border-base-200 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600" />
                    <div>
                      <p className="text-[11px] font-semibold">Dhaka Craft</p>
                      <p className="text-[9px] text-base-content/40">Secure checkout</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-700">
                    ৳ secured
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-[10px] uppercase tracking-wider text-base-content/35">
                    Order total
                  </p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight">৳4,800.00</p>
                  <p className="mt-1 text-[11px] text-base-content/45">Handwoven jamdani saree</p>
                  <div className="mt-5 space-y-2">
                    {[
                      ["bKash", "Wallet", true],
                      ["Visa / Mastercard", "Card", false],
                      ["Nagad", "Wallet", false],
                    ].map(([label, hint, active]) => (
                      <div
                        key={String(label)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-3 py-2.5",
                          active
                            ? "border-teal-600 bg-teal-50/60"
                            : "border-base-200 bg-base-100",
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "grid h-6 w-6 place-items-center rounded-md text-[9px] font-bold",
                              active ? "bg-pink-100 text-pink-700" : "bg-base-100 text-base-content/40",
                            )}
                          >
                            {label === "bKash" ? "b" : label === "Nagad" ? "N" : "V"}
                          </span>
                          <div>
                            <p className="text-[11px] font-medium">{label}</p>
                            <p className="text-[9px] text-base-content/40">{hint}</p>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "h-3.5 w-3.5 rounded-full border",
                            active ? "border-teal-600 bg-teal-600" : "border-base-300",
                          )}
                        />
                      </div>
                    ))}
                  </div>
                  <button className="mt-4 w-full rounded-xl bg-teal-700 py-2.5 text-[11px] font-semibold text-white">
                    Pay ৳4,800.00
                  </button>
                  <p className="mt-2 text-center text-[8.5px] text-base-content/35">
                    Sandbox checkout · no real money moves
                  </p>
                </div>
              </div>
              <div className="absolute -bottom-5 -right-3 hidden rounded-2xl border border-base-300 bg-base-100 p-3 shadow-xl sm:block">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <BadgeCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold">Proof ready</p>
                    <p className="mono text-[8px] text-base-content/40">0x8f3a…c21d</p>
                  </div>
                </div>
              </div>
            </div>
            </Reveal>
          </div>

          <div className="mt-14">
            <SettlementFlow />
          </div>
        </section>

        {/* Proof section */}
        <section id="proof" className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(16,185,129,0.16),transparent_60%)]" />
          <Parallax className="pointer-events-none absolute inset-0 opacity-25" distance={70}>
            <AmbientVideo
              src={assetPath("/video/hero-network.mp4")}
              poster={assetPath("/video/hero-poster.webp")}
              className="h-full w-full object-cover mix-blend-screen"
            />
          </Parallax>
          <LazyProofLattice className="proof-lattice pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_78%)]" />
          <Parallax className="pointer-events-none absolute inset-0" distance={90}>
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_30%_80%,rgba(20,184,166,0.16),transparent_55%)]" />
          </Parallax>
          <div className="relative mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
              <Reveal>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  Verifiable settlement
                </p>
                <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                  Every taka has a receipt.
                </h2>
                <p className="mt-5 max-w-lg text-sm leading-7 text-white/55">
                  A settlement batch is a promise. BD Blockchain AnchorPay turns it into a proof: a Merkle
                  root on a permissioned chain, verifiable by the merchant, the bank and an
                  auditor — without publishing a single customer record.
                </p>
                <ul className="mt-7 space-y-3">
                  {[
                    "Merkle root anchored per settlement batch",
                    "Individual payments stay private off-chain",
                    "Bank and auditor nodes can verify independently",
                    "No public token, no crypto custody",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[12.5px] text-white/65">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                        <Check className="h-3 w-3" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/verify" className="btn btn-primary gap-2">
                    Verify a proof <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/docs#settlements"
                    className="btn btn-outline border-white/15 text-white hover:bg-white/10"
                  >
                    How anchoring works
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={0.1}>
              <TiltCard intensity={4}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lottie
                      src={assetPath("/animations/block-loading.lottie")}
                      label="Permissioned blockchain animation"
                      className="h-10 w-10 shrink-0"
                      fallback={
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
                          <ShieldCheck className="h-4 w-4" />
                        </span>
                      }
                    />
                    <div>
                      <p className="text-[11px] font-semibold text-white">Settlement batch</p>
                      <p className="mono text-[9px] text-white/35">batch_2026_12_09</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-1 text-[9px] font-medium text-emerald-300">
                    <Check className="h-2.5 w-2.5" /> Anchored
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-xl bg-black/25 p-3">
                    <p className="text-[9px] uppercase tracking-wider text-white/30">Merkle root</p>
                    <p className="mono mt-1 break-all text-[10px] text-emerald-200/80">
                      0x8f3a5c9d1e7b4a2f6c8d0e3b7a1f9c4d2e6b8a0c5f7d9e1b3a5c7e9f1b3d5c7
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-black/25 p-3">
                      <p className="text-[9px] uppercase tracking-wider text-white/30">Items</p>
                      <p className="mt-1 text-sm font-semibold">42 payments</p>
                    </div>
                    <div className="rounded-xl bg-black/25 p-3">
                      <p className="text-[9px] uppercase tracking-wider text-white/30">Net settled</p>
                      <p className="mt-1 text-sm font-semibold">৳128,420.00</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 p-3">
                    <p className="text-[9px] uppercase tracking-wider text-white/30">
                      Proof path · payment #17
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {[
                        "leaf  0x4d2e…9a1c",
                        "sibling  0x7b1f…c3e8",
                        "sibling  0x2a9d…f6b4",
                        "sibling  0x9c3e…a7d2",
                      ].map((line) => (
                        <p key={line} className="mono text-[9px] text-white/45">
                          {line}
                        </p>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 text-[9px] text-emerald-300">
                      <Check className="h-3 w-3" /> Root matches in your browser
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[9px] text-white/35">
                  <span>Permissioned · QBFT · Besu</span>
                  <span className="mono">block 1,284,921</span>
                </div>
              </div>
              </TiltCard>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Developers */}
        <section id="developers" className="bg-base-100">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-20">
              <Reveal className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                  Developer experience
                </p>
                <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                  Built for the way you ship.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-7 text-base-content/60">
                  A gateway that respects your time. One integration, predictable errors, and
                  a sandbox that behaves like production.
                </p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {[
                    ["API keys + scopes", "Read/write separation"],
                    ["Idempotency", "Retries never double-charge"],
                    ["Signed webhooks", "HMAC + replay + logs"],
                    ["Sandbox", "Test cards, pending states"],
                    ["TypeScript + Python SDKs", "Typed errors, async"],
                    ["Framework plugins", "WooCommerce, Shopify, Odoo"],
                  ].map(([title, subtitle]) => (
                    <div key={title} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                        <Check className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="text-[11.5px] font-medium">{title}</p>
                        <p className="text-[10px] text-base-content/40">{subtitle}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/docs" className="btn btn-primary gap-2">
                    Read the docs <ArrowUpRight className="h-4 w-4" />
                  </Link>
                  <Link href="/register" className="btn btn-outline">
                    Create sandbox account
                  </Link>
                </div>
              </Reveal>
              <Reveal delay={0.1} className="min-w-0">
                <CodeTabs className="min-w-0" />
              </Reveal>
            </div>
          </div>
        </section>

        <Corridors />

        {/* Pricing */}
        <section id="pricing" className="border-y border-base-300 bg-base-200">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                Pricing
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                Start free. Pay for what moves.
              </h2>
              <p className="mt-4 text-sm leading-7 text-base-content/60">
                Sandbox is free. Live pricing is agreed with your PSO/PSP partner and depends
                on volume, method mix and settlement speed.
              </p>
            </div>
            </Reveal>

            <Stagger className="mt-10 grid gap-4 lg:grid-cols-3">
              {pricing.map((plan) => (
                <StaggerItem key={plan.name} className="h-full">
                <div
                  className={cn(
                    "relative flex h-full flex-col rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl",
                    plan.featured
                      ? "border-teal-700 bg-ink text-white shadow-2xl"
                      : "border-base-300 bg-base-100",
                  )}
                >
                  {plan.featured ? (
                    <span className="absolute -top-3 left-6 rounded-full bg-lime-300 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-ink">
                      Most popular
                    </span>
                  ) : null}
                  <p
                    className={cn(
                      "text-xs font-semibold uppercase tracking-[0.14em]",
                      plan.featured ? "text-emerald-300" : "text-teal-700",
                    )}
                  >
                    {plan.name}
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-[11px]",
                      plan.featured ? "text-white/45" : "text-base-content/40",
                    )}
                  >
                    {plan.tagline}
                  </p>
                  <div className="mt-5 flex items-end gap-1.5">
                    <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
                    <span
                      className={cn(
                        "pb-1 text-[10px]",
                        plan.featured ? "text-white/40" : "text-base-content/40",
                      )}
                    >
                      {plan.priceSuffix}
                    </span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className={cn(
                          "flex items-start gap-2 text-[12px]",
                          plan.featured ? "text-white/65" : "text-base-content/60",
                        )}
                      >
                        <Check
                          className={cn(
                            "mt-0.5 h-3.5 w-3.5 shrink-0",
                            plan.featured ? "text-emerald-300" : "text-emerald-600",
                          )}
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={
                      plan.name === "Enterprise"
                        ? "mailto:hello@anchorpay.dev"
                        : isStaticDemo
                          ? "/checkout/demo_checkout_001"
                          : "/register"
                    }
                    className={cn(
                      "btn mt-6",
                      plan.featured ? "btn-primary" : "btn-outline",
                    )}
                  >
                    {isStaticDemo && plan.name !== "Enterprise" ? "Try the checkout" : plan.cta}
                  </Link>
                </div>
                </StaggerItem>
              ))}
            </Stagger>
            <Reveal delay={0.15}>
            <p className="mt-5 text-center text-[10px] text-base-content/35">
              Sandbox pricing shown for demonstration. Live MDR, settlement fees and taxes are
              set by the licensed operator and bank partners.
            </p>
            </Reveal>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="bg-base-100">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-20">
              <Reveal>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                  Security & compliance
                </p>
                <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">
                  Built to pass the questions banks ask.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-7 text-base-content/60">
                  Hosted fields keep card data out of your servers. The ledger keeps every
                  movement explainable. The chain keeps every batch verifiable.
                </p>
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[11.5px] leading-6 text-amber-900/75">
                  <strong className="font-semibold">Live launch gate:</strong> a Bangladesh Bank
                  PSO/PSP licence or licensed partner, PCI DSS validation, and bank/MFS
                  agreements. This build is designed for that model, not around it.
                </div>
              </Reveal>
              <Stagger className="grid gap-3 sm:grid-cols-2">
                {[
                  [ShieldCheck, "PCI DSS scope", "Hosted checkout (SAQ-A) keeps PAN out of merchant systems."],
                  [Fingerprint, "3-D Secure", "Issuer authentication and risk-based challenge orchestration."],
                  [FileCheck2, "Audit trail", "Append-only events, actor IDs, IP and request IDs."],
                  [Landmark, "Trust ledger", "Double-entry books reconcile to bank payouts."],
                  [LockKeyhole, "Role-based access", "Merchant, ops, auditor and admin separation."],
                  [Boxes, "Partner-ready", "PSO, bank and MFS adapters behind stable interfaces."],
                  [Fingerprint, "Tokenization", "Saved cards are replaced with tokens; the PAN stays out of merchant systems."],
                  [FileCheck2, "ISO 27001-ready controls", "Access, change and incident controls designed for an ISO-aligned operator."],
                ].map(([Icon, title, body]) => {
                  const IconComponent = Icon as typeof ShieldCheck;
                  return (
                    <StaggerItem key={String(title)} className="h-full">
                      <div className="h-full rounded-2xl border border-base-300 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-700/20 hover:shadow-lg">
                        <IconComponent className="h-4 w-4 text-teal-700" />
                        <h3 className="mt-3 text-[12px] font-semibold">{String(title)}</h3>
                        <p className="mt-1 text-[11px] leading-5 text-base-content/50">
                          {String(body)}
                        </p>
                      </div>
                    </StaggerItem>
                  );
                })}
              </Stagger>
            </div>
          </div>
        </section>

        {/* Industry solutions */}
        <section id="solutions" className="border-t border-base-300 bg-base-200">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
              <Reveal>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
                  Solutions
                </p>
                <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">
                  Built for the businesses Bangladesh runs on.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-7 text-base-content/60">
                  The same checkout, invoice and settlement primitives fit a marketplace, a
                  hospital, a school or a retail chain. Configure the flow; don&apos;t rebuild the
                  payment stack.
                </p>
                <Link href="/docs#channels" className="btn btn-outline btn-sm mt-5 gap-1.5">
                  See channel support <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Reveal>
              <Stagger className="flex flex-wrap gap-2">
                {[
                  "E-commerce",
                  "F-commerce",
                  "Education",
                  "Healthcare",
                  "Restaurant",
                  "Retail",
                  "NGO",
                  "RMG",
                  "FMCG",
                  "Logistics",
                  "Fintech",
                  "Subscriptions",
                ].map((industry) => (
                  <StaggerItem key={industry}>
                    <span className="inline-flex rounded-xl border border-base-300 bg-base-100 px-3.5 py-2 text-[11px] font-medium text-base-content/60 transition hover:-translate-y-0.5 hover:border-teal-700/25 hover:text-base-content">
                      {industry}
                    </span>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-base-300 bg-base-200">
          <div className="mx-auto max-w-4xl px-5 py-20 sm:px-8 lg:py-28">
            <Reveal>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                FAQ
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                The questions we get first.
              </h2>
            </div>
            </Reveal>
            <Reveal delay={0.08}>
            <div className="mt-8 border-t border-base-300">
              {faqs.map((faq) => (
                <details key={faq.q} className="group border-b border-base-300 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-sm font-medium">
                    {faq.q}
                    <ChevronRight className="h-4 w-4 shrink-0 text-base-content/35 transition group-open:rotate-90" />
                  </summary>
                  <p className="mt-3 max-w-3xl text-[12.5px] leading-6 text-base-content/55">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
            </Reveal>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-ink px-5 py-6 sm:px-8">
          <Reveal>
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-600 px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
            <div className="absolute inset-0 bg-grid-dark opacity-40" />
            <div className="float-soft absolute -right-16 -top-24 h-72 w-72 rounded-full bg-lime-300/10 blur-3xl" />
            <div className="float-soft absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-emerald-300/10 blur-3xl [animation-delay:2s]" />
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-200/80">
                  Ready when you are
                </p>
                <h2 className="mt-3 max-w-2xl text-3xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-4xl">
                  Make settlement verifiable.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/70">
                  Open the sandbox, run a payment, create a settlement and verify the proof.
                  The whole flow is live in this build.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={isStaticDemo ? "/checkout/demo_checkout_001" : "/register"}
                  className="btn border-0 bg-base-100 text-teal-800 hover:bg-emerald-50"
                >
                  {isStaticDemo ? "Try the checkout demo" : "Create sandbox account"}{" "}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isStaticDemo ? "/docs" : "/login"}
                  className="btn btn-outline border-white/25 text-white hover:bg-white/10"
                >
                  {isStaticDemo ? "Read the docs" : "Sign in"}
                </Link>
              </div>
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter locale={locale} />
    </div>
  );
}
