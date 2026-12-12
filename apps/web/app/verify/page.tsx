"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, Loader2, Search, ShieldCheck, Sparkles } from "lucide-react";
import type { SettlementProof } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { isStaticDemo } from "@/lib/static-demo";
import { staticDemoProof } from "@/lib/static-proof";
import { ProofView } from "@/components/proof-view";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";

export default function VerifyPage() {
  const [settlementId, setSettlementId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [proof, setProof] = useState<SettlementProof | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoRan = useRef(false);

  async function verifyValues(settlement: string, payment: string) {
    if (!settlement.trim() || !payment.trim()) {
      setError("Enter both the settlement ID and a payment ID from that batch.");
      return;
    }
    if (isStaticDemo) {
      setError(null);
      setProof(staticDemoProof);
      return;
    }
    setLoading(true);
    setError(null);
    setProof(null);
    try {
      const result = await apiFetch<SettlementProof>(
        `/public/proofs/${encodeURIComponent(settlement.trim())}/${encodeURIComponent(payment.trim())}`,
      );
      setProof(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not verify that proof.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    const params = new URLSearchParams(window.location.search);
    const settlement = params.get("settlement") ?? (isStaticDemo ? staticDemoProof.settlement_id : "");
    const payment = params.get("payment") ?? (isStaticDemo ? staticDemoProof.payment_id : "");
    setSettlementId(settlement);
    setPaymentId(payment);
    if (isStaticDemo) {
      setProof(staticDemoProof);
    } else if (settlement && payment) {
      void verifyValues(settlement, payment);
    }
    // Auto-verify runs once for a deep link; manual submits call verifyValues directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verify() {
    await verifyValues(settlementId, paymentId);
  }

  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav />
      <main>
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_20%,rgba(16,185,129,0.18),transparent_60%)]" />
          <div className="relative mx-auto max-w-5xl px-5 py-16 sm:px-8 lg:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" /> Public proof verifier
              </span>
              <h1 className="mt-5 text-3xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-5xl">
                Don&apos;t trust the dashboard.
                <br />
                <span className="text-gradient-light">Verify the math.</span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/55">
                Enter a settlement batch and one of its payments. Your browser recomputes the
                Merkle root from the proof path — no login, no API secret.
              </p>
            </div>

            <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur sm:p-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-medium text-white/45">
                    Settlement ID
                  </span>
                  <input
                    value={settlementId}
                    onChange={(event) => setSettlementId(event.target.value)}
                    placeholder="e.g. 16812ee3-…"
                    className="input input-bordered w-full border-white/10 bg-white/5 font-mono text-[11px] text-white placeholder:text-white/20"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-medium text-white/45">
                    Payment ID
                  </span>
                  <input
                    value={paymentId}
                    onChange={(event) => setPaymentId(event.target.value)}
                    placeholder="e.g. 5cdc2f62-…"
                    className="input input-bordered w-full border-white/10 bg-white/5 font-mono text-[11px] text-white placeholder:text-white/20"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void verify()}
                  disabled={loading}
                  className="btn btn-primary mt-5 h-10 gap-1.5 self-start sm:mt-[22px]"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  Verify
                </button>
              </div>
              <p className="mt-2 text-[9.5px] text-white/30">
                Tip: open a settlement from the merchant dashboard and click “Proof” on any
                payment to get these IDs.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 lg:py-16">
          {isStaticDemo ? (
            <div className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-[11px] leading-5 text-emerald-900">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p>
                <strong className="font-semibold">Preloaded sandbox proof.</strong>{" "}
                The Merkle root below is real keccak256 and recomputes entirely in your browser.
                The chain anchor is simulated on the static preview; run the full stack to anchor
                a live batch.
              </p>
            </div>
          ) : null}

          {error ? (
            <div className="flex items-start gap-2 rounded-2xl border border-error/20 bg-error/5 p-4 text-sm text-error">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">Verification failed</p>
                <p className="mt-0.5 text-xs text-error/75">{error}</p>
              </div>
            </div>
          ) : null}

          {proof ? (
            <div className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-soft sm:p-7">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold">Proof loaded</h2>
                  <p className="text-[10.5px] text-base-content/40">
                    Recomputed locally from the leaf and proof path
                  </p>
                </div>
              </div>
              <ProofView proof={proof} />
            </div>
          ) : !error ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["1", "Pick a settlement", "A batch groups captured payments into one bank payout."],
                ["2", "Pick a payment", "Its leaf commits to the payment ID, amount, fee and net."],
                ["3", "Recompute", "Hash the leaf with each sibling. The result must equal the root."],
              ].map(([step, title, body]) => (
                <div key={step} className="rounded-2xl border border-base-300 bg-base-100 p-5">
                  <span className="mono text-[10px] text-teal-700">{step.padStart(2, "0")}</span>
                  <h3 className="mt-2 text-xs font-semibold">{title}</h3>
                  <p className="mt-1 text-[10.5px] leading-5 text-base-content/45">{body}</p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-6 rounded-2xl border border-base-300 bg-base-100 p-5">
            <h2 className="text-sm font-semibold">What this proves — and what it doesn&apos;t</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                  It proves
                </p>
                <ul className="mt-2 space-y-1.5 text-[10.5px] leading-5 text-base-content/55">
                  <li>• This payment was included in the anchored batch.</li>
                  <li>• The batch total and item count match the root.</li>
                  <li>• The operator did not quietly change the batch later.</li>
                </ul>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-base-content/40">
                  It does not prove
                </p>
                <ul className="mt-2 space-y-1.5 text-[10.5px] leading-5 text-base-content/55">
                  <li>• The customer actually paid (see the bank payout).</li>
                  <li>• The merchant received the bank transfer (see the bank reference).</li>
                  <li>• A public token exists — there is none.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
