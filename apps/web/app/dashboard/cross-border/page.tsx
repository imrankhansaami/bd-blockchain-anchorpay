"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Globe2,
  Landmark,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { Balance, FxQuote, Paginated, Payout } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDateTime, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";

type Corridor = {
  currency: string;
  name: string;
  corridor: string;
  indicative_rate: number;
  fee_bps: number;
  settlement: string;
};

export default function CrossBorderPage() {
  const { data: corridorsData } = useApi<{ corridors: Corridor[]; note: string }>("/fx/corridors");
  const { data: payouts, mutate: mutatePayouts } = useApi<Paginated<Payout>>(
    "/payouts?page_size=20",
  );
  const { data: balance, mutate: mutateBalance } = useApi<Balance>("/merchants/me/balance");

  const [amount, setAmount] = useState("5000");
  const [currency, setCurrency] = useState("USD");
  const [quote, setQuote] = useState<FxQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [destination, setDestination] = useState({
    name: "",
    account: "",
    purpose: "supplier_payment",
  });

  useEffect(() => {
    setQuote(null);
  }, [amount, currency]);

  async function getQuote() {
    const value = Math.round(Number(amount) * 100);
    if (!value || value < 100000) {
      toast.error("Enter at least BDT 1,000");
      return;
    }
    setQuoting(true);
    try {
      const result = await apiFetch<FxQuote>("/fx/quotes", {
        method: "POST",
        body: JSON.stringify({ to_currency: currency, amount_minor: value }),
      });
      setQuote(result);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create quote");
    } finally {
      setQuoting(false);
    }
  }

  async function sendPayout() {
    if (!quote) return;
    if (!destination.name.trim() || !destination.account.trim()) {
      toast.error("Beneficiary name and account are required");
      return;
    }
    setSending(true);
    try {
      const payout = await apiFetch<Payout>("/payouts", {
        method: "POST",
        body: JSON.stringify({
          amount_minor: quote.amount_minor,
          destination_type: "cross_border",
          destination_name: destination.name,
          destination_account: destination.account,
          to_currency: quote.to_currency,
          purpose: destination.purpose,
        }),
      });
      toast.success("Payout queued", {
        description: `${formatMoney(payout.amount_minor)} → ${payout.receive_currency} ${(
          (payout.receive_amount_minor ?? 0) / 100
        ).toLocaleString()} · ${payout.status}`,
      });
      setPayoutOpen(false);
      setQuote(null);
      setDestination({ name: "", account: "", purpose: "supplier_payment" });
      await Promise.all([mutatePayouts(), mutateBalance()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create payout");
    } finally {
      setSending(false);
    }
  }

  const corridors = corridorsData?.corridors ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Cross-border</h2>
        <p className="mt-1 text-xs text-base-content/45">
          Quote BDT to USD, AED, SGD or EUR with the fee and arrival time shown up front.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-700">
                  <Globe2 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold">Get a quote</h3>
                  <p className="text-[10px] text-base-content/40">
                    Available {formatMoney(balance?.available_minor ?? 0)}
                  </p>
                </div>
              </div>
              <span className="badge badge-ghost badge-xs border-0">Sandbox FX</span>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_120px]">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  You send (BDT)
                </span>
                <input
                  type="number"
                  min="1000"
                  step="100"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Receive
                </span>
                <select
                  value={currency}
                  onChange={(event) => setCurrency(event.target.value)}
                  className="select select-bordered w-full bg-white"
                >
                  {corridors.map((corridor) => (
                    <option key={corridor.currency} value={corridor.currency}>
                      {corridor.currency}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={() => void getQuote()}
              disabled={quoting}
              className="btn btn-primary btn-sm mt-3 w-full gap-1.5"
            >
              {quoting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              {quoting ? "Quoting…" : "Get quote"}
            </button>

            {quote ? (
              <div className="mt-4 rounded-2xl border border-teal-700/15 bg-teal-50/40 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-teal-800/50">Recipient gets</p>
                    <p className="mt-1 text-2xl font-semibold tracking-tight text-teal-900">
                      {quote.to_currency}{" "}
                      {(quote.receive_amount_minor / 100).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-2 py-1 text-[9px] font-medium text-teal-700">
                    {quote.corridor}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                  <div>
                    <p className="text-teal-900/45">Rate</p>
                    <p className="mt-0.5 font-medium text-teal-900">
                      1 {quote.to_currency} = ৳{quote.rate.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-teal-900/45">Fee</p>
                    <p className="mt-0.5 font-medium text-teal-900">{formatMoney(quote.fee_minor)}</p>
                  </div>
                  <div>
                    <p className="text-teal-900/45">Quote expires</p>
                    <p className="mt-0.5 font-medium text-teal-900">
                      {new Date(quote.expires_at).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPayoutOpen(true)}
                  className="btn btn-primary btn-xs mt-3 w-full gap-1.5"
                >
                  <Send className="h-3 w-3" /> Request payout
                </button>
                <p className="mt-2 text-[9px] leading-4 text-teal-900/45">
                  Indicative sandbox rate. Live FX requires an AD bank or licensed corridor partner.
                </p>
              </div>
            ) : null}
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recent payouts</h3>
              <span className="text-[9.5px] text-base-content/35">{payouts?.total ?? 0} total</span>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                    <th>Reference</th>
                    <th>Destination</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts?.items.map((payout) => (
                    <tr key={payout.id} className="text-[10.5px]">
                      <td>
                        <p className="mono text-[9.5px]">{payout.reference}</p>
                        <p className="text-[9px] text-base-content/35">
                          {formatDateTime(payout.created_at)}
                        </p>
                      </td>
                      <td>
                        <p>{payout.destination_name}</p>
                        <p className="text-[9px] text-base-content/35">
                          {payout.corridor ?? "Local"} · {payout.destination_masked}
                        </p>
                      </td>
                      <td className="text-right">
                        <p className="font-medium">{formatMoney(payout.amount_minor)}</p>
                        <p className="text-[9px] text-base-content/35">
                          {payout.receive_currency
                            ? `${payout.receive_currency} ${(
                                (payout.receive_amount_minor ?? 0) / 100
                              ).toLocaleString()}`
                            : ""}
                        </p>
                      </td>
                      <td>
                        <StatusBadge status={payout.status} />
                      </td>
                    </tr>
                  ))}
                  {payouts?.items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[10.5px] text-base-content/40">
                        No payouts yet.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold">Corridors</h3>
            <div className="mt-3 space-y-2">
              {corridors.map((corridor) => (
                <button
                  key={corridor.currency}
                  type="button"
                  onClick={() => setCurrency(corridor.currency)}
                  className={
                    "flex w-full items-center justify-between rounded-xl border p-3 text-left transition " +
                    (currency === corridor.currency
                      ? "border-teal-600 bg-teal-50/40"
                      : "border-base-200 hover:border-teal-700/20")
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-base-100 text-[10px] font-semibold">
                      {corridor.currency}
                    </span>
                    <div>
                      <p className="text-[11px] font-medium">{corridor.name}</p>
                      <p className="text-[9.5px] text-base-content/35">{corridor.settlement}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-medium">৳{corridor.indicative_rate.toFixed(2)}</p>
                    <p className="text-[9px] text-base-content/35">per 1 {corridor.currency}</p>
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[9.5px] leading-4 text-base-content/35">
              {corridorsData?.note}
            </p>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Compliance checklist</h3>
            </div>
            <ul className="mt-3 space-y-2">
              {[
                "Merchant KYB approved",
                "Beneficiary sanctions screening",
                "Purpose code captured",
                "AD bank / partner approval",
                "Invoice or contract on file",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-[10.5px] text-base-content/55">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-[9.5px] leading-4 text-amber-900/60">
              <CircleAlert className="mr-1 inline h-3 w-3" />
              Live FX is partner-dependent and requires Bangladesh Bank approval. This screen is a
              sandbox quote.
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-ink p-4 text-white sm:p-5">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-emerald-300" />
              <h3 className="text-sm font-semibold">How the corridor works</h3>
            </div>
            <div className="mt-3 space-y-2.5">
              {[
                ["01", "Quote and compliance capture"],
                ["02", "AD bank / partner approves"],
                ["03", "Local payout or stablecoin leg"],
                ["04", "Settlement proof recorded"],
              ].map(([step, label]) => (
                <div key={step} className="flex items-center gap-2.5">
                  <span className="mono text-[9px] text-white/25">{step}</span>
                  <p className="text-[10.5px] text-white/55">{label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[9px] leading-4 text-white/30">
              The Bangladesh leg always runs through a licensed institution. No public stablecoin
              touches the local customer.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={payoutOpen}
        onClose={() => setPayoutOpen(false)}
        title="Send a cross-border payout"
        description={quote ? `${formatMoney(quote.amount_minor)} → ${quote.to_currency}` : undefined}
        footer={
          <>
            <button onClick={() => setPayoutOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void sendPayout()}
              disabled={sending}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {sending ? "Sending…" : "Queue payout"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="rounded-xl bg-base-200/60 p-3 text-[10.5px] leading-5 text-base-content/55">
            This creates a pending payout for compliance review. No funds leave the sandbox.
          </div>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Beneficiary name
            </span>
            <input
              value={destination.name}
              onChange={(event) => setDestination({ ...destination, name: event.target.value })}
              placeholder="Al Noor Trading LLC"
              className="input input-bordered w-full bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Account / IBAN
            </span>
            <input
              value={destination.account}
              onChange={(event) => setDestination({ ...destination, account: event.target.value })}
              placeholder="AE070331234567890123456"
              className="input input-bordered w-full bg-white font-mono text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">Purpose</span>
            <select
              value={destination.purpose}
              onChange={(event) => setDestination({ ...destination, purpose: event.target.value })}
              className="select select-bordered w-full bg-white"
            >
              <option value="supplier_payment">Supplier payment</option>
              <option value="professional_services">Professional services</option>
              <option value="digital_services">Digital services</option>
              <option value="royalty">Royalty / IP</option>
            </select>
          </label>
          {quote ? (
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-base-200 p-3 text-[10.5px]">
              <div>
                <p className="text-base-content/35">You send</p>
                <p className="mt-0.5 font-semibold">{formatMoney(quote.amount_minor)}</p>
              </div>
              <div className="text-right">
                <p className="text-base-content/35">Recipient gets</p>
                <p className="mt-0.5 font-semibold">
                  {quote.to_currency}{" "}
                  {(quote.receive_amount_minor / 100).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
