"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowUpRight,
  BadgePercent,
  Check,
  CreditCard,
  FileText,
  Landmark,
  Link2,
  QrCode,
  Repeat,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  {
    id: "cards",
    label: "Cards",
    icon: CreditCard,
    methods: ["Visa", "Mastercard", "American Express", "UnionPay", "Diners Club", "Nexus", "Q-Cash"],
    note: "Local and international cards through one hosted checkout. 3-D Secure and tokenization-ready.",
  },
  {
    id: "mfs",
    label: "Mobile banking",
    icon: Smartphone,
    methods: ["bKash", "Nagad", "Rocket", "Upay", "Tap", "Pathao Pay", "MYCash", "MCash", "OK Wallet", "Islami Wallet"],
    note: "Bangladesh's wallets in one integration, with the same capture, refund and settlement flow.",
  },
  {
    id: "banks",
    label: "Internet banking",
    icon: Landmark,
    methods: ["City Bank", "IBBL", "BRAC Bank", "Southeast Bank", "Dutch-Bangla", "MTB", "Prime Bank", "Bank Asia", "NCC Bank", "Standard Chartered"],
    note: "Bank redirects, verified callbacks and a consistent ledger entry for every payment.",
  },
  {
    id: "wallets",
    label: "Wallets",
    icon: Wallet,
    methods: ["GPay", "Lenden", "DMoney", "Rupali Cash"],
    note: "Digital wallet rails for campaigns, disbursements and consumer checkout.",
  },
  {
    id: "emi",
    label: "EMI",
    icon: BadgePercent,
    methods: [],
    note: "Offer card EMI from 30+ banks without separate bank integrations or paper forms.",
  },
  {
    id: "qr",
    label: "Bangla QR",
    icon: QrCode,
    methods: [],
    note: "One QR for cards, MFS and internet banking — at the counter, on an invoice, or on delivery.",
  },
] as const;

const amounts = [10_000, 25_000, 48_000, 100_000];
const tenures = [3, 6, 9, 12, 18, 24];

export function PaymentMethods() {
  const [active, setActive] = useState<(typeof tabs)[number]["id"]>("cards");
  const [emiAmount, setEmiAmount] = useState(48_000);
  const [tenure, setTenure] = useState(6);
  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];
  const monthly = useMemo(() => Math.round(emiAmount / tenure), [emiAmount, tenure]);

  return (
    <section id="payment-methods" className="border-y border-base-300 bg-base-100">
      <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-600 dark:text-teal-300">
              Payment methods
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-4xl">
              All the ways Bangladesh pays. One integration.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-base-content/60">
              Cards, mobile banking, internet banking, wallets, EMI and Bangla QR.
              One checkout, one ledger, one settlement file — instead of six vendor contracts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["33+ channels", "10 MFS", "10 banks", "30+ EMI banks"].map((item) => (
              <span
                key={item}
                className="rounded-full border border-teal-700/20 bg-teal-700/[0.06] px-3 py-1.5 text-[10px] font-medium text-teal-600 dark:text-teal-300"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  aria-pressed={active === tab.id}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border p-3 text-left text-[11px] font-medium transition-all duration-200",
                    active === tab.id
                      ? "border-teal-700/30 bg-teal-700 text-white shadow-[0_12px_30px_-18px_rgba(15,118,110,0.8)]"
                      : "border-base-300 bg-base-100 text-base-content/60 hover:-translate-y-0.5 hover:border-teal-700/20 hover:text-base-content",
                  )}
                >
                  <tab.icon className="h-4 w-4 shrink-0" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-3xl border border-base-300 bg-base-200/60 p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-700/10 text-teal-700 dark:text-teal-300">
                  <current.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{current.label}</p>
                  <p className="mt-1 text-[12px] leading-6 text-base-content/50">{current.note}</p>
                </div>
              </div>

              {current.methods.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {current.methods.map((method) => (
                    <span
                      key={method}
                      className="rounded-lg border border-base-300 bg-base-100 px-2.5 py-1.5 text-[10px] font-medium text-base-content/60"
                    >
                      {method}
                    </span>
                  ))}
                </div>
              ) : null}

              {active === "emi" ? (
                <div className="mt-5 rounded-2xl border border-base-300 bg-base-100 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold">EMI calculator</p>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-base-content/35">
                      Illustrative
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {amounts.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setEmiAmount(amount)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[10px] font-medium transition",
                          emiAmount === amount
                            ? "border-teal-700 bg-teal-700 text-white"
                            : "border-base-300 text-base-content/55 hover:border-teal-700/30",
                        )}
                      >
                        ৳{amount.toLocaleString("en-US")}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {tenures.map((months) => (
                      <button
                        key={months}
                        type="button"
                        onClick={() => setTenure(months)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[10px] font-medium transition",
                          tenure === months
                            ? "border-lime-500 bg-lime-300 text-ink"
                            : "border-base-300 text-base-content/55 hover:border-lime-500/40",
                        )}
                      >
                        {months} months
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 flex items-end justify-between border-t border-base-300 pt-3">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.12em] text-base-content/35">
                        Estimated monthly
                      </p>
                      <p className="mt-1 text-2xl font-semibold tracking-tight">
                        ৳{monthly.toLocaleString("en-US")}
                      </p>
                    </div>
                    <p className="max-w-[45%] text-right text-[9px] leading-4 text-base-content/35">
                      Before bank interest. Final plan is set by the issuing bank.
                    </p>
                  </div>
                </div>
              ) : null}

              {active === "qr" ? (
                <div className="mt-5 grid gap-4 rounded-2xl border border-base-300 bg-base-100 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
                  <div className="mx-auto rounded-xl bg-white p-2.5 shadow-sm">
                    <QRCodeSVG
                      value="https://imrankhansaami.github.io/bd-blockchain-anchorpay/checkout/demo_checkout_001/"
                      size={112}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#0b1220"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold">Scan with any Bangla QR app</p>
                    <ul className="mt-2 space-y-1.5">
                      {[
                        "Customer scans the merchant QR",
                        "Enters the amount and authorises with PIN/OTP",
                        "Merchant receives the payment in the bank account",
                      ].map((step) => (
                        <li key={step} className="flex items-start gap-1.5 text-[10px] leading-4 text-base-content/50">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                          {step}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/checkout/demo_checkout_001"
                      className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-teal-700 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                    >
                      Open the QR checkout demo <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-base-300 bg-ink p-6 text-white">
            <div className="absolute inset-0 bg-grid-dark opacity-40" />
            <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-medium text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" /> One integration
              </span>
              <p className="mt-4 text-2xl font-semibold tracking-[-0.02em]">
                Add a channel without another contract.
              </p>
              <p className="mt-2 text-[12px] leading-6 text-white/50">
                The checkout API stays the same when you add a rail. The ledger posts the same
                double-entry journal. The settlement batch still anchors one proof.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {[
                  ["33+", "payment channels"],
                  ["10", "mobile banking brands"],
                  ["30+", "EMI banks"],
                  ["1", "settlement ledger"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-lg font-semibold text-emerald-200">{value}</p>
                    <p className="text-[9px] uppercase tracking-[0.12em] text-white/35">{label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-white/30">
                  Checkout API
                </p>
                <pre className="mono mt-1.5 overflow-x-auto text-[9.5px] leading-5 text-emerald-100/70">
{`POST /v1/payments
{
  "amount_minor": 480000,
  "currency": "BDT",
  "methods": ["card", "mfs", "bank", "emi", "qr"]
}`}
                </pre>
              </div>
              <Link
                href="/checkout/demo_checkout_001"
                className="btn btn-primary btn-sm mt-5 gap-1.5"
              >
                Try the checkout demo <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[9px] uppercase tracking-[0.12em] text-white/35">
                <span>5-minute sandbox</span>
                <span>24/7 support</span>
                <span>Campaign management</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            [Link2, "Payment links", "Create a link, share it, get paid. Fixed or customer-entered amount, multi-currency and instant notifications.", "/docs#payment-links"],
            [FileText, "Invoices", "Send an invoice by email or SMS, accept partial payments and tips, and track reminders from one dashboard.", "/invoice/demo"],
            [Repeat, "Subscriptions", "Tokenized cards and scheduled charges for SaaS, gyms, schools and recurring services.", "/docs#subscriptions"],
          ].map(([Icon, title, body, href]) => {
            const IconComponent = Icon as typeof Link2;
            return (
              <Link
                key={String(title)}
                href={String(href)}
                className="card-lift group rounded-2xl border border-base-300 bg-base-100 p-4"
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-700/10 text-teal-700 dark:text-teal-300">
                  <IconComponent className="h-4 w-4" />
                </span>
                <p className="mt-3 text-[12px] font-semibold">{String(title)}</p>
                <p className="mt-1 text-[10.5px] leading-5 text-base-content/50">{String(body)}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-teal-700 dark:text-teal-300">
                  Learn more <ArrowUpRight className="h-3 w-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
        <p className="mt-5 text-[9.5px] leading-5 text-base-content/35">
          Channel counts describe the production connector model. Sandbox availability depends on
          partner enablement; EMI and international acquiring require bank/PSP approval.
        </p>
      </div>
    </section>
  );
}
