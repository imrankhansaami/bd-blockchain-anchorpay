"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Check,
  Clock,
  Database,
  FileCheck2,
  Fingerprint,
  Globe2,
  Languages,
  Landmark,
  LockKeyhole,
  Printer,
  ShieldCheck,
  Sparkles,
  Store,
  Wallet,
  Waypoints,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SettlementFlow } from "@/components/motion/settlement-flow";

const demoLinks = [
  {
    icon: Wallet,
    title: "Hosted checkout",
    body: "A customer pays with cards, bKash, Nagad or Bangla QR through a checkout that carries the merchant brand.",
    href: "/checkout/demo_checkout_001",
    label: "Open checkout",
  },
  {
    icon: ShieldCheck,
    title: "Public proof verifier",
    body: "Recompute a batch Merkle root from the leaf and proof path, entirely in the browser — no login, no API secret.",
    href: "/verify",
    label: "Verify the proof",
  },
  {
    icon: FileCheck2,
    title: "Invoice demo",
    body: "Send a branded invoice, accept a partial payment or tip, and keep the payment timeline beside the bill.",
    href: "/invoice/demo",
    label: "Open invoice",
  },
  {
    icon: Waypoints,
    title: "Channels & EMI",
    body: "Explore cards, 10 MFS, 10 banks, wallets, the EMI calculator and Bangla QR in one channel view.",
    href: "/#payment-methods",
    label: "Explore channels",
  },
];

export function EpsPitch() {
  return (
    <div className="min-h-screen bg-base-200 text-base-content">
      <div className="bg-[#0b7a4b] px-5 py-2 text-center text-[10px] font-medium uppercase tracking-[0.14em] text-white print:hidden">
        Private technical briefing · Prepared for EPS · No endorsement implied
      </div>

      <header className="sticky top-0 z-50 border-b border-base-300 bg-base-100/95 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <Logo href="/" textClassName="text-base-content" />
            <span className="hidden items-center gap-1.5 rounded-full border border-[#0b7a4b]/20 bg-[#0b7a4b]/5 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#0b7a4b] sm:inline-flex dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0b7a4b]" />
              Prepared for EPS
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="#bangla-summary"
              data-no-translate
              className="btn btn-ghost btn-sm gap-1.5 text-base-content/65 hover:bg-base-200 hover:text-base-content"
            >
              <Languages className="h-4 w-4" />
              <span className="hidden text-[11px] font-medium sm:inline">বাংলা সারসংক্ষেপ</span>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => window.print()}
              className="btn btn-ghost btn-sm btn-circle hidden text-base-content/65 hover:bg-base-200 hover:text-base-content sm:inline-flex"
              aria-label="Print or save as PDF"
              title="Print / Save PDF"
            >
              <Printer className="h-4 w-4" />
            </button>
            <Link href="/verify" className="btn btn-primary btn-sm gap-1.5 px-3">
              <span className="hidden sm:inline">Live proof demo</span>
              <span className="sm:hidden">Proof</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-40" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(16,185,129,0.18),transparent_60%)]" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-medium text-emerald-200">
                <Sparkles className="h-3.5 w-3.5" /> EPS × AnchorPay · Technical collaboration
              </span>
              <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
                Keep the gateway.
                <br />
                <span className="text-gradient-light">Add the proof.</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/60">
                EPS already moves the money. AnchorPay adds a permissioned settlement and audit
                layer beside it — no replacement, no public crypto, no change to the customer
                checkout.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/verify" className="btn btn-primary gap-2 border-0 bg-lime-300 text-ink hover:bg-lime-200">
                  Open the proof demo <ArrowUpRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/checkout/demo_checkout_001"
                  className="btn btn-outline gap-2 border-white/15 text-white hover:bg-white/10"
                >
                  See the merchant flow <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-white/35">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-emerald-300" /> Same checkout
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-emerald-300" /> Same acquiring
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3 w-3 text-emerald-300" /> Same brand
                </span>
              </p>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-[32px] bg-emerald-400/[0.06] blur-2xl" />
              <div className="relative rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                    Proposal at a glance
                  </p>
                  <span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-white/45">
                    Sidecar
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    ["Model", "Add-on settlement & audit layer"],
                    ["Pilot", "30 days · one settlement batch"],
                    ["Ask", "Technical collaboration only"],
                    ["Traffic", "No production traffic required"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
                      <span className="text-[10px] text-white/35">{label}</span>
                      <span className="text-right text-[10.5px] font-medium text-white/80">{value}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3">
                  <p className="text-[10px] leading-5 text-emerald-100/75">
                    We bring the proof layer. EPS keeps the licence, the merchants and the
                    relationship.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-base-300 bg-base-100">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-7 sm:px-8 lg:grid-cols-4">
            {[
              ["0", "replacement of the EPS gateway"],
              ["1", "Merkle proof per settlement batch"],
              ["30", "day technical collaboration"],
              ["100%", "customer data stays off-chain"],
            ].map(([value, label]) => (
              <div key={label}>
                <p className="text-2xl font-semibold tracking-tight text-[#0b7a4b] dark:text-emerald-300">
                  {value}
                </p>
                <p className="mt-1 text-[10px] leading-4 text-base-content/45">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b7a4b] dark:text-emerald-300">
              The gap
            </p>
            <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
              The money moves. The evidence doesn&apos;t.
            </h2>
            <p className="mt-4 text-sm leading-7 text-base-content/60">
              A gateway settles funds. The reconciliation, dispute and audit trail still live in
              spreadsheets and inboxes. That is the layer we want to upgrade.
            </p>
          </div>
          <div className="mt-8 grid gap-3 md:grid-cols-3">
            {[
              [
                Banknote,
                "Reconciliation is manual",
                "Ops teams match settlement files, bank statements and merchant reports. One mismatch can take days to trace.",
              ],
              [
                Fingerprint,
                "Disputes need evidence",
                "The payment, the capture and the payout sit in different systems. Proving what happened becomes archaeology.",
              ],
              [
                Globe2,
                "New products need trust",
                "Escrow, cross-border and marketplace payouts need a shared record before a bank or auditor will scale them.",
              ],
            ].map(([Icon, title, body]) => {
              const IconComponent = Icon as typeof Banknote;
              return (
                <div key={String(title)} className="rounded-2xl border border-base-300 bg-base-100 p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0b7a4b]/10 text-[#0b7a4b] dark:text-emerald-300">
                    <IconComponent className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{String(title)}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-base-content/55">{String(body)}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="upgrade" className="border-y border-base-300 bg-base-100">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <SettlementFlow
              eyebrow="The upgrade"
              title="The EPS gateway stays. A proof layer is added."
              description="EPS captures the payment as it does today. A sidecar ledger records the double-entry journal, groups the batch and anchors one Merkle root. The merchant, bank and auditor verify the same receipt."
              badge="Permissioned · no public token"
            />
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-base-content/40">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600" /> No change to the customer checkout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600" /> No customer data on-chain
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3 w-3 text-emerald-600" /> One proof per settlement batch
              </span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-base-300 bg-base-100 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-base-content/40">
                Stays with EPS
              </p>
              <ul className="mt-4 space-y-3">
                {[
                  "The gateway, checkout and merchant brand",
                  "Acquiring relationships and pricing",
                  "PSO/PSP licence and bank partnerships",
                  "Merchant onboarding and support",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[12px] leading-5 text-base-content/60">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b] dark:text-emerald-300" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-[#0b7a4b]/20 bg-[#0b7a4b]/[0.05] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b7a4b] dark:text-emerald-300">
                Added by AnchorPay
              </p>
              <ul className="mt-4 space-y-3">
                {[
                  "A sidecar double-entry ledger per merchant",
                  "Batch Merkle roots anchored on a permissioned chain",
                  "A public verifier for merchants, banks and auditors",
                  "Escrow and cross-border state without public crypto",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[12px] leading-5 text-base-content/60">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b] dark:text-emerald-300" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-y border-base-300 bg-base-100">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b7a4b] dark:text-emerald-300">
                  Demo path
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                  Four screens. One story.
                </h2>
              </div>
              <p className="max-w-sm text-[11px] leading-5 text-base-content/45">
                Follow the links left to right in the meeting. Every link below works on the
                static preview without a backend.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {demoLinks.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="card-lift group flex h-full flex-col rounded-2xl border border-base-300 bg-base-100 p-5"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0b7a4b]/10 text-[#0b7a4b] dark:text-emerald-300">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1.5 flex-1 text-[11px] leading-5 text-base-content/50">{item.body}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[10.5px] font-medium text-[#0b7a4b] dark:text-emerald-300">
                    {item.label}
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="pilot" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b7a4b] dark:text-emerald-300">
                The pilot
              </p>
              <h2 className="mt-3 text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
                30 days. One batch. No production traffic.
              </h2>
              <p className="mt-4 text-sm leading-7 text-base-content/60">
                A technical collaboration, not a procurement exercise. We mirror one settlement
                batch into a sidecar ledger, anchor its root on a permissioned test chain and hand
                your team a verifier. If the numbers do not reconcile, we stop.
              </p>
              <div className="mt-6 rounded-2xl border border-[#0b7a4b]/20 bg-[#0b7a4b]/[0.05] p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0b7a4b] dark:text-emerald-300">
                  What we need from EPS
                </p>
                <ul className="mt-3 space-y-2">
                  {[
                    "One ops or settlement engineer for a weekly 45-minute review",
                    "One historical settlement batch and its bank reference",
                    "A sandbox merchant and a signed NDA",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2 text-[11px] leading-5 text-base-content/60">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b] dark:text-emerald-300" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="mailto:hello@anchorpay.dev?subject=EPS%20settlement%20proof%20pilot"
                className="btn btn-primary mt-5 gap-2"
              >
                Start the pilot conversation <ArrowRight className="h-4 w-4" />
              </a>
            </div>

            <div className="space-y-3">
              {[
                ["Week 1", "Mirror", "Webhook and settlement-file mirror. No customer data leaves the source."],
                ["Week 2", "Reconcile", "Double-entry journal and trial balance against the EPS batch."],
                ["Week 3", "Anchor", "Merkle root and permissioned-chain anchor on the test network."],
                ["Week 4", "Verify", "Merchant/auditor verifier, bank reference and pilot review."],
              ].map(([week, title, body], index) => (
                <div key={week} className="flex gap-4 rounded-2xl border border-base-300 bg-base-100 p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#0b7a4b]/10 text-[10px] font-semibold text-[#0b7a4b] dark:text-emerald-300">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.14em] text-base-content/35">{week}</p>
                    <p className="mt-0.5 text-[12px] font-semibold">{title}</p>
                    <p className="mt-1 text-[10.5px] leading-5 text-base-content/50">{body}</p>
                  </div>
                </div>
              ))}
              <div className="rounded-2xl border border-base-300 bg-ink p-4 text-white">
                <p className="text-[9px] uppercase tracking-[0.14em] text-white/35">Success metrics</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    ["100%", "batch reconciliation"],
                    ["< 5s", "proof verification"],
                    ["0", "customer rows on-chain"],
                  ].map(([value, label]) => (
                    <div key={label}>
                      <p className="text-lg font-semibold text-emerald-300">{value}</p>
                      <p className="text-[8.5px] leading-3 text-white/35">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-base-300 bg-base-100">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b7a4b] dark:text-emerald-300">
                Guardrails
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                Blockchain, without the crypto risk.
              </h2>
              <p className="mt-4 text-sm leading-7 text-base-content/60">
                This is a permissioned audit layer, not a token. The operating model is designed
                around the existing Bangladesh Bank, PCI DSS and bank-partner perimeter.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [Landmark, "Licensed perimeter", "PSO/PSP/AD-bank partner, not a replacement for EPS's licence."],
                [LockKeyhole, "PCI DSS scope", "Hosted checkout keeps card data out of merchant systems."],
                [Database, "Off-chain data", "Only hashes and the batch root touch the chain."],
                [Globe2, "No public token", "No retail crypto, no custody and no stablecoin."],
              ].map(([Icon, title, body]) => {
                const IconComponent = Icon as typeof Landmark;
                return (
                  <div key={String(title)} className="rounded-2xl border border-base-300 bg-base-200/50 p-4">
                    <IconComponent className="h-4 w-4 text-[#0b7a4b] dark:text-emerald-300" />
                    <p className="mt-3 text-[11px] font-semibold">{String(title)}</p>
                    <p className="mt-1 text-[10px] leading-5 text-base-content/45">{String(body)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="bangla-summary" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
          <div className="rounded-3xl border border-[#0b7a4b]/20 bg-[#0b7a4b]/[0.05] p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0b7a4b] dark:text-emerald-300">
              বাংলা সারসংক্ষেপ
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">
              ইপিএসের গেটওয়ে থাকবে। যোগ হবে প্রমাণের স্তর।
            </h2>
            <ul className="mt-4 grid gap-2 text-[12px] leading-6 text-base-content/65 sm:grid-cols-2">
              {[
                "ইপিএসের চেকআউট, ব্র্যান্ড, অ্যাকোয়ারিং ও মার্চেন্ট সম্পর্ক অপরিবর্তিত থাকবে।",
                "প্রতিটি সেটেলমেন্ট ব্যাচের জন্য ডাবল-এন্ট্রি লেজার ও মার্কল প্রুফ যোগ হবে।",
                "মার্চেন্ট, ব্যাংক ও অডিটর একটি পাবলিক ভেরিফায়ার দিয়ে প্রুফ যাচাই করতে পারবেন।",
                "কোনো পাবলিক টোকেন বা ক্রিপ্টো কাস্টডি নেই; গ্রাহক ডেটা অফ-চেইন থাকবে।",
                "৩০ দিনের টেকনিক্যাল পাইলট—একটি ব্যাচ, কোনো প্রোডাকশন ট্রাফিক ছাড়াই।",
                "পাইলটের পরই বাণিজ্যিক বা লাইসেন্সিং আলোচনা; শুরুতে কোনো প্রতিশ্রুতি নয়।",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0b7a4b] dark:text-emerald-300" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[10px] leading-5 text-base-content/40">
              এই পৃষ্ঠাটি ইপিএস ফাউন্ডারের জন্য একটি প্রাইভেট টেকনিক্যাল ব্রিফিং। ইপিএস নামটি
              শুধু প্রস্তাবের প্রেক্ষাপটে ব্যবহৃত; কোনো অনুমোদন বা অংশীদারিত্ব এখনো নিশ্চিত নয়।
            </p>
          </div>
        </section>

        <section className="bg-[#0b7a4b] px-5 py-14 text-white sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-emerald-100/70">
                The ask
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                A 30-day technical collaboration.
              </h2>
              <p className="mt-2 max-w-xl text-[12px] leading-6 text-emerald-50/70">
                One batch, one engineer, one verifier. If the proof does not reconcile, EPS walks
                away with a documented result and no production dependency.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/verify" className="btn border-0 bg-white text-[#0b7a4b] hover:bg-emerald-50">
                Open proof demo <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href="mailto:hello@anchorpay.dev?subject=EPS%20settlement%20proof%20pilot"
                className="btn btn-outline border-white/30 text-white hover:bg-white/10"
              >
                Email the team
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-base-300 bg-base-100 px-5 py-6 print:hidden">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-3 text-[9.5px] leading-4 text-base-content/35 sm:flex-row sm:items-center">
          <p>
            Prepared for EPS · Confidential technical briefing · AnchorPay reference implementation
          </p>
          <p className="flex flex-wrap items-center gap-3">
            <a
              href="https://github.com/imrankhansaami/bd-blockchain-anchorpay/blob/main/docs/pitch/eps-demo-script.md"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-base-content/60"
            >
              Presenter notes
            </a>
            <span>Production payments require a Bangladesh Bank licence or licensed partner.</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
