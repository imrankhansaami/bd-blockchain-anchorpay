"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock,
  CreditCard,
  Loader2,
  LockKeyhole,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { CheckoutResult, CheckoutSession } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Lottie } from "@/components/lottie";
import { assetPath } from "@/lib/base-path";
import { isStaticDemo, staticCheckoutSession } from "@/lib/static-demo";

const methodIcons: Record<string, typeof CreditCard> = {
  card: CreditCard,
  card_intl: CreditCard,
  mfs_bkash: Smartphone,
  mfs_nagad: Smartphone,
  mfs_rocket: Smartphone,
  bank: Banknote,
  wallet: Wallet,
  qr: QrCode,
};

const methodColors: Record<string, string> = {
  card: "bg-sky-50 text-sky-700",
  card_intl: "bg-sky-50 text-sky-700",
  mfs_bkash: "bg-pink-50 text-pink-700",
  mfs_nagad: "bg-orange-50 text-orange-700",
  mfs_rocket: "bg-purple-50 text-purple-700",
  bank: "bg-teal-50 text-teal-700",
  wallet: "bg-emerald-50 text-emerald-700",
  qr: "bg-emerald-50 text-emerald-700",
};

const banks = ["City Bank", "Islami Bank", "Southeast Bank", "Meghna Bank"];

function formatCard(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const { data: apiSession, error, isLoading } = useApi<CheckoutSession>(
    isStaticDemo ? null : `/checkout/${token}`,
  );
  const session = isStaticDemo ? staticCheckoutSession : apiSession;

  const [step, setStep] = useState<"method" | "details" | "processing" | "success" | "pending" | "failed">(
    "method",
  );
  const [method, setMethod] = useState("card");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [mfsNumber, setMfsNumber] = useState("");
  const [bank, setBank] = useState(banks[0]);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [emiTenure, setEmiTenure] = useState(6);

  const selectedMethod = useMemo(
    () => session?.methods.find((item) => item.id === method) ?? session?.methods[0],
    [session, method],
  );

  useEffect(() => {
    if (!session) return;
    if (["captured", "refunded", "partially_refunded"].includes(session.status)) {
      setStep("success");
    }
    if (session.status === "pending") setStep("pending");
    if (session.status === "failed") setStep("failed");
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(session.expires_at).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (step !== "success" || !result || result.status !== "captured") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const colors = ["#0f766e", "#10b981", "#a3e635", "#fbbf24"];
      confetti({
        particleCount: 80,
        spread: 72,
        startVelocity: 38,
        origin: { y: 0.72 },
        colors,
        disableForReducedMotion: true,
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.75 },
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.75 },
          colors,
          disableForReducedMotion: true,
        });
      }, 180);
    });
    return () => {
      cancelled = true;
    };
  }, [step, result]);

  useEffect(() => {
    if (step !== "pending" || isStaticDemo) return;
    const timer = window.setInterval(async () => {
      try {
        const status = await apiFetch<{ status: string; payment_id: string }>(
          `/checkout/${token}/status`,
        );
        if (status.status === "captured") setStep("success");
        if (status.status === "failed") setStep("failed");
      } catch {
        // Keep polling; transient network errors are fine.
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [step, token]);

  async function pay() {
    setFormError(null);
    if (method === "card" || method === "card_intl") {
      if (cardNumber.replace(/\s/g, "").length < 15) {
        setFormError("Enter a valid card number. Try 4242 4242 4242 4242.");
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(expiry)) {
        setFormError("Enter expiry as MM/YY.");
        return;
      }
      if (cvv.length < 3) {
        setFormError("Enter the 3-digit CVV.");
        return;
      }
    }
    if (method.startsWith("mfs_") && !/^01\d{9}$/.test(mfsNumber)) {
      setFormError("Enter a valid 11-digit wallet number.");
      return;
    }

    setStep("processing");

    if (isStaticDemo) {
      window.setTimeout(() => {
        setResult({
          status: "captured",
          payment_id: staticCheckoutSession.payment_id,
          message: "Payment captured in the static GitHub Pages demo.",
          redirect_url: null,
          receipt_id: "rcpt_static_demo_001",
        });
        setStep("success");
      }, 1400);
      return;
    }

    try {
      const response = await apiFetch<CheckoutResult>(`/checkout/${token}/pay`, {
        method: "POST",
        body: JSON.stringify({
          method,
          card_number: cardNumber,
          expiry,
          cvv,
          cardholder_name: cardName,
          mfs_number: mfsNumber,
          bank_code: bank,
        }),
      });
      setResult(response);
      if (response.status === "captured") setStep("success");
      else if (response.status === "pending") setStep("pending");
      else setStep("failed");
    } catch (err) {
      setStep("details");
      setFormError(err instanceof ApiError ? err.message : "Payment failed. Please try again.");
    }
  }

  if (!isStaticDemo && isLoading) {
    return (
      <div data-theme="anchor" className="grid min-h-screen place-items-center bg-[#f3f5f1]">
        <div className="flex items-center gap-2 text-sm text-base-content/40">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading checkout…
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div data-theme="anchor" className="grid min-h-screen place-items-center bg-[#f3f5f1] px-5">
        <div className="w-full max-w-md rounded-2xl border border-base-300 bg-white p-8 text-center shadow-soft">
          <CircleAlert className="mx-auto h-8 w-8 text-error/60" />
          <h1 className="mt-3 text-lg font-semibold">Checkout not found</h1>
          <p className="mt-1 text-xs leading-5 text-base-content/45">
            The link may have expired or been cancelled. Ask the merchant for a new payment link.
          </p>
          <Link href="/" className="btn btn-primary btn-sm mt-5">
            Back to BD Blockchain AnchorPay
          </Link>
        </div>
      </div>
    );
  }

  const brand = session.brand_color || "#0f766e";
  const expired = secondsLeft === 0;
  const timer =
    secondsLeft === null
      ? "—"
      : (() => {
          const days = Math.floor(secondsLeft / 86_400);
          const hours = Math.floor((secondsLeft % 86_400) / 3_600);
          const minutes = Math.floor((secondsLeft % 3_600) / 60);
          const seconds = secondsLeft % 60;
          if (days > 0) return `${days}d ${hours}h`;
          if (hours > 0) {
            return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
          }
          return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
        })();

  if (step === "success") {
    return (
      <CheckoutFrame session={session} brand={brand}>
        <div className="rounded-3xl border border-base-300 bg-white p-7 text-center shadow-soft sm:p-10">
          <Lottie
            src={assetPath("/animations/payment-success.lottie")}
            label="Payment successful"
            className="mx-auto h-20 w-20"
            fallback={
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
            }
          />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            Payment received
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {formatMoney(session.amount_minor, session.currency)}
          </h1>
          <p className="mt-1 text-xs text-base-content/45">
            {session.description ?? `Order ${session.reference}`}
          </p>
          <div className="mx-auto mt-5 max-w-sm rounded-xl bg-base-100 p-3 text-left">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-base-content/40">Reference</span>
              <span className="mono">{session.reference}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
              <span className="text-base-content/40">Receipt</span>
              <span className="mono">{result?.receipt_id ?? session.payment_id}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
              <span className="text-base-content/40">Merchant</span>
              <span className="font-medium">{session.merchant_name}</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-center gap-1.5 text-[9.5px] text-base-content/35">
            <ShieldCheck className="h-3 w-3 text-emerald-600" />
            A settlement proof will be anchored when the merchant settles.
          </div>
          {result?.redirect_url ? (
            <a
              href={result.redirect_url}
              className="btn btn-primary btn-sm mt-5 w-full gap-1.5"
              style={{ backgroundColor: brand, borderColor: brand }}
            >
              Return to merchant <ArrowRight className="h-3.5 w-3.5" />
            </a>
          ) : (
            <Link href="/" className="btn btn-primary btn-sm mt-5 w-full">
              Done
            </Link>
          )}
        </div>
      </CheckoutFrame>
    );
  }

  if (step === "failed") {
    return (
      <CheckoutFrame session={session} brand={brand}>
        <div className="rounded-3xl border border-base-300 bg-white p-7 text-center shadow-soft sm:p-10">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-error/10 text-error">
            <CircleAlert className="h-8 w-8" />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-error">
            Payment failed
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">The issuer declined it.</h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-base-content/45">
            {result?.message ?? "No funds moved. Ask the merchant for a new payment link to try again."}
          </p>
          <div className="mx-auto mt-5 max-w-sm rounded-xl bg-base-100 p-3 text-left text-[10.5px]">
            <div className="flex items-center justify-between">
              <span className="text-base-content/40">Reference</span>
              <span className="mono">{session.reference}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-base-content/40">Amount</span>
              <span className="font-medium">{formatMoney(session.amount_minor)}</span>
            </div>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setStep("method");
                setResult(null);
              }}
              className="btn btn-outline btn-sm gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Try again
            </button>
            <Link href="/" className="btn btn-ghost btn-sm">
              Back to BD Blockchain AnchorPay
            </Link>
          </div>
        </div>
      </CheckoutFrame>
    );
  }

  if (step === "pending") {
    return (
      <CheckoutFrame session={session} brand={brand}>
        <div className="rounded-3xl border border-base-300 bg-white p-7 text-center shadow-soft sm:p-10">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-50 text-amber-600">
            <Clock className="h-8 w-8" />
          </div>
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-700">
            Confirming payment
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">Waiting for the wallet</h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-base-content/45">
            {result?.message ?? "The wallet is still confirming. Keep this page open; it updates automatically."}
          </p>
          <div className="mx-auto mt-5 flex max-w-sm items-center justify-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[10.5px] text-amber-800">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Checking every 3 seconds · {formatMoney(session.amount_minor)}
          </div>
          <p className="mt-3 text-[9.5px] text-base-content/35">
            In sandbox, a pending wallet can be captured from the merchant dashboard.
          </p>
        </div>
      </CheckoutFrame>
    );
  }

  return (
    <CheckoutFrame session={session} brand={brand}>
      <div className="grid overflow-hidden rounded-3xl border border-base-300 bg-white shadow-soft lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative hidden flex-col justify-between bg-ink p-6 text-white lg:flex">
          <div className="absolute inset-0 bg-grid-dark opacity-40" />
          <div className="relative">
            <div className="flex items-center gap-2">
              <span
                className="grid h-9 w-9 place-items-center rounded-lg text-[12px] font-bold"
                style={{ backgroundColor: brand }}
              >
                {session.merchant_name.slice(0, 1)}
              </span>
              <div>
                <p className="text-[12px] font-semibold">{session.merchant_name}</p>
                <p className="text-[9px] text-white/35">{session.store_name}</p>
              </div>
            </div>
            <div className="mt-8">
              <p className="text-[10px] uppercase tracking-wider text-white/30">Order total</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">
                {formatMoney(session.amount_minor, session.currency)}
              </p>
              <p className="mt-2 text-[11px] text-white/50">
                {session.description ?? `Order ${session.reference}`}
              </p>
            </div>
            <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-[10px] text-white/40">
              <div className="flex items-center justify-between">
                <span>Reference</span>
                <span className="mono text-white/60">{session.reference}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Customer</span>
                <span className="text-white/60">{session.customer_name ?? "Guest"}</span>
              </div>
            </div>
          </div>
          <div className="relative space-y-2">
            <div className="flex items-center gap-1.5 text-[9px] text-white/35">
              <ShieldCheck className="h-3 w-3 text-emerald-300" />
              PCI DSS-ready hosted checkout
            </div>
            <div className="flex items-center gap-1.5 text-[9px] text-white/35">
              <LockKeyhole className="h-3 w-3 text-emerald-300" />
              Card data never touches the merchant server
            </div>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-1 text-[8.5px] text-white/35">
              <span className="h-1 w-1 rounded-full bg-emerald-400" /> Sandbox · no real money
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 lg:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-base-content/35">
                Secure checkout
              </p>
              <h1 className="mt-0.5 text-lg font-semibold tracking-tight">
                Pay {formatMoney(session.amount_minor, session.currency)}
              </h1>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-base-100 px-2 py-1 text-[9.5px] text-base-content/45">
              <Clock className="h-3 w-3" /> {timer}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {session.methods.map((item) => {
              const Icon = methodIcons[item.id] ?? CreditCard;
              const selected = method === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMethod(item.id);
                    setStep("details");
                    setFormError(null);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border p-2.5 text-left transition",
                    selected
                      ? "border-teal-600 bg-teal-50/40 ring-1 ring-teal-600/10"
                      : "border-base-200 hover:border-base-300",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-md",
                      methodColors[item.id] ?? "bg-base-100 text-base-content/40",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[10.5px] font-medium leading-tight">{item.label}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[8.5px] leading-tight text-base-content/35">
                      {item.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {step === "method" ? (
            <div className="mt-4 rounded-xl border border-dashed border-base-300 bg-base-100/60 p-4 text-center text-[10.5px] text-base-content/45">
              Pick a payment method to continue.
            </div>
          ) : null}

          {step === "processing" ? (
            <div className="mt-4 flex flex-col items-center justify-center rounded-xl bg-base-100 py-8">
              <Lottie
                src={assetPath("/animations/payment-processing.lottie")}
                label="Processing payment"
                className="h-14 w-14"
                fallback={<Loader2 className="h-5 w-5 animate-spin text-teal-700" />}
              />
              <p className="mt-1 text-xs font-medium">Contacting the issuer…</p>
              <p className="mt-0.5 text-[10px] text-base-content/35">Do not close this page.</p>
            </div>
          ) : null}

          {(step === "details" || step === "processing") && method === "card" ? (
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Card number
                </span>
                <div className="relative">
                  <input
                    value={cardNumber}
                    onChange={(event) => setCardNumber(formatCard(event.target.value))}
                    placeholder="4242 4242 4242 4242"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    className="input input-bordered w-full bg-white pr-10 font-mono text-xs"
                  />
                  <CreditCard className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/25" />
                </div>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                    Expiry
                  </span>
                  <input
                    value={expiry}
                    onChange={(event) => setExpiry(formatExpiry(event.target.value))}
                    placeholder="MM/YY"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    className="input input-bordered w-full bg-white font-mono text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                    CVV
                  </span>
                  <input
                    value={cvv}
                    onChange={(event) => setCvv(event.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="123"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    className="input input-bordered w-full bg-white font-mono text-xs"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Name on card
                </span>
                <input
                  value={cardName}
                  onChange={(event) => setCardName(event.target.value)}
                  placeholder="Ayesha Rahman"
                  autoComplete="cc-name"
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <div className="flex items-center gap-1.5 rounded-lg bg-base-100 px-2.5 py-2 text-[9px] text-base-content/35">
                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                Sandbox: use 4242 4242 4242 4242. 4000 0000 0000 0002 declines.
              </div>
              {isStaticDemo ? (
                <div className="rounded-xl border border-teal-700/20 bg-teal-50/60 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold text-teal-800">EMI preview · sandbox</p>
                    <span className="text-[9px] text-teal-700/60">30+ banks</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[3, 6, 9, 12].map((months) => (
                      <button
                        key={months}
                        type="button"
                        onClick={() => setEmiTenure(months)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1.5 text-[9px] font-medium transition",
                          emiTenure === months
                            ? "border-teal-700 bg-teal-700 text-white"
                            : "border-teal-700/20 bg-white text-teal-800 hover:border-teal-700/40",
                        )}
                      >
                        {months} months
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] text-teal-900/60">
                    ৳{Math.round(session.amount_minor / 100 / emiTenure).toLocaleString("en-US")} / month
                    · final plan set by the issuing bank.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {(step === "details" || step === "processing") && method.startsWith("mfs_") ? (
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  {selectedMethod?.label} number
                </span>
                <input
                  value={mfsNumber}
                  onChange={(event) => setMfsNumber(event.target.value.replace(/\D/g, "").slice(0, 11))}
                  placeholder="01700000000"
                  inputMode="numeric"
                  className="input input-bordered w-full bg-white font-mono text-xs"
                />
              </label>
              <div className="rounded-xl border border-base-200 bg-base-100 p-3 text-[10px] leading-5 text-base-content/45">
                You will receive a prompt in the {selectedMethod?.label} app. Approve it to complete
                the payment. Sandbox uses <span className="mono">01700000000</span> for success and{" "}
                <span className="mono">01800000000</span> for pending.
              </div>
            </div>
          ) : null}

          {(step === "details" || step === "processing") && method === "bank" ? (
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Select your bank
                </span>
                <select
                  value={bank}
                  onChange={(event) => setBank(event.target.value)}
                  className="select select-bordered w-full bg-white"
                >
                  {banks.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <div className="rounded-xl border border-base-200 bg-base-100 p-3 text-[10px] leading-5 text-base-content/45">
                You will be redirected to the bank&apos;s internet banking login in production.
                This sandbox approves immediately.
              </div>
            </div>
          ) : null}

          {(step === "details" || step === "processing") && method === "qr" ? (
            <div className="mt-4 rounded-xl border border-base-200 bg-base-100 p-4 text-center">
              <div className="mx-auto w-fit rounded-xl bg-white p-3 shadow-sm">
                <QRCodeSVG
                  value="https://imrankhansaami.github.io/bd-blockchain-anchorpay/checkout/demo_checkout_001/"
                  size={150}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#0b1220"
                />
              </div>
              <p className="mt-3 text-[11px] font-semibold">Scan with any Bangla QR-enabled app</p>
              <p className="mx-auto mt-1 max-w-xs text-[10px] leading-5 text-base-content/45">
                Scan the QR, enter the amount and authorise with your PIN. This sandbox QR points
                to the demo checkout.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] text-emerald-700">
                <ShieldCheck className="h-3 w-3" /> Demo QR · no real money
              </p>
            </div>
          ) : null}

          {formError ? (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-error/20 bg-error/5 px-3 py-2 text-[10.5px] text-error">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {formError}
            </div>
          ) : null}

          {expired ? (
            <div className="mt-3 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-[10.5px] text-warning">
              This checkout has expired. Ask the merchant for a new link.
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              if (step === "method") setStep("details");
              else void pay();
            }}
            disabled={step === "processing" || expired}
            className="btn mt-4 w-full gap-1.5 border-0 text-white"
            style={{ backgroundColor: brand }}
          >
            {step === "processing" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
            {step === "method"
              ? "Continue"
              : step === "processing"
                ? "Processing…"
                : `Pay ${formatMoney(session.amount_minor, session.currency)}`}
            {step !== "processing" ? <ArrowRight className="h-4 w-4" /> : null}
          </button>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[8.5px] text-base-content/30">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-2.5 w-2.5" /> 3-D Secure
            </span>
            <span className="inline-flex items-center gap-1">
              <LockKeyhole className="h-2.5 w-2.5" /> TLS 1.3
            </span>
            <span className="inline-flex items-center gap-1">
              <Check className="h-2.5 w-2.5" /> PCI DSS-ready
            </span>
          </div>
          <p className="mt-2 text-center text-[8.5px] text-base-content/25">
            Protected by BD Blockchain AnchorPay · Sandbox checkout, no real funds
          </p>
        </div>
      </div>
    </CheckoutFrame>
  );
}

function CheckoutFrame({
  session,
  brand,
  children,
}: {
  session: CheckoutSession;
  brand: string;
  children: React.ReactNode;
}) {
  return (
    <div data-theme="anchor" className="min-h-screen bg-[#f3f5f1]">
      <header className="border-b border-base-300 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-5">
          <div className="flex items-center gap-2">
            <span
              className="grid h-7 w-7 place-items-center rounded-lg text-[10px] font-bold text-white"
              style={{ backgroundColor: brand }}
            >
              {session.merchant_name.slice(0, 1)}
            </span>
            <span className="text-[11px] font-semibold">{session.merchant_name}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-full border border-base-300 bg-white px-2.5 py-1 text-[9px] text-base-content/45">
            <LockKeyhole className="h-3 w-3 text-emerald-600" /> Secure checkout
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-5 sm:py-12">{children}</main>
      <footer className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-5 pb-8 text-[9px] text-base-content/30">
        <span>© 2026 {session.merchant_name}. Powered by BD Blockchain AnchorPay.</span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Sandbox environment · no real money
        </span>
      </footer>
    </div>
  );
}
