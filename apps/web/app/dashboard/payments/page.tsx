"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CreditCard,
  Download,
  Filter,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Paginated, Payment, PaymentDetail } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import {
  formatDateTime,
  formatMoney,
  methodLabel,
  statusLabel,
  timeAgo,
  truncateMiddle,
} from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";
import { CopyButton } from "@/components/copy-button";

const statuses = ["", "captured", "pending", "failed", "refunded", "partially_refunded", "created"];
const methods = ["", "card", "mfs_bkash", "mfs_nagad", "mfs_rocket", "bank", "card_intl"];

export default function PaymentsPage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState(q);
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("q");
    if (initial) setQ(initial);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [q]);

  const query = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      page_size: "20",
    });
    if (status) params.set("status", status);
    if (method) params.set("method", method);
    if (debouncedQ) params.set("q", debouncedQ);
    return params.toString();
  }, [page, status, method, debouncedQ]);

  const { data, error, isLoading, mutate } = useApi<Paginated<Payment>>(`/payments?${query}`);
  const {
    data: detail,
    mutate: mutateDetail,
  } = useApi<PaymentDetail>(selectedId ? `/payments/${selectedId}` : null);

  const totalPages = data ? Math.max(Math.ceil(data.total / data.page_size), 1) : 1;
  const selected = detail ?? data?.items.find((item) => item.id === selectedId) ?? null;
  const refundable = selected ? selected.amount_minor - selected.refunded_minor : 0;

  function openDetail(payment: Payment) {
    setSelectedId(payment.id);
    setRefundOpen(false);
    setRefundAmount("");
    setRefundReason("");
  }

  async function submitRefund() {
    if (!selected) return;
    const value = Number(refundAmount);
    if (!value || value > refundable) {
      toast.error(`Refund must be between ৳0.01 and ${formatMoney(refundable)}`);
      return;
    }
    setRefunding(true);
    try {
      await apiFetch(`/payments/${selected.id}/refund`, {
        method: "POST",
        body: JSON.stringify({
          amount_minor: Math.round(value * 100),
          reason: refundReason || undefined,
        }),
      });
      toast.success("Refund processed", {
        description: `${formatMoney(Math.round(value * 100))} returned to the customer.`,
      });
      setRefundOpen(false);
      await Promise.all([mutate(), mutateDetail()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Refund failed");
    } finally {
      setRefunding(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Payments</h2>
          <p className="mt-1 text-xs text-base-content/45">
            Every checkout, refund and risk signal in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              toast.info("Export started", {
                description: "In production this streams a signed CSV from the ledger.",
              });
            }}
            className="btn btn-outline btn-sm gap-1.5 bg-white"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          <Link href="/dashboard/links" className="btn btn-primary btn-sm gap-1.5">
            <Plus className="h-3.5 w-3.5" /> New payment link
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-base-300 bg-white">
        <div className="flex flex-col gap-2 border-b border-base-200 p-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-base-content/30" />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search reference, description or payment ID"
              className="input input-bordered input-sm w-full bg-base-100 pl-9 text-xs"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/30 hover:text-base-content/60"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </label>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-[10px] text-base-content/35 sm:inline-flex">
              <Filter className="h-3 w-3" /> Filter
            </span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className="select select-bordered select-sm bg-base-100 text-[11px]"
              aria-label="Filter by status"
            >
              {statuses.map((value) => (
                <option key={value || "all"} value={value}>
                  {value ? statusLabel(value) : "All statuses"}
                </option>
              ))}
            </select>
            <select
              value={method}
              onChange={(event) => {
                setMethod(event.target.value);
                setPage(1);
              }}
              className="select select-bordered select-sm bg-base-100 text-[11px]"
              aria-label="Filter by method"
            >
              {methods.map((value) => (
                <option key={value || "all"} value={value}>
                  {value ? methodLabel(value) : "All methods"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-error">Could not load payments</p>
            <p className="mt-1 text-xs text-base-content/45">{error.message}</p>
            <button onClick={() => void mutate()} className="btn btn-primary btn-sm mt-3">
              Retry
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr className="border-base-200 text-[9.5px] uppercase tracking-wider text-base-content/35">
                  <th>Reference</th>
                  <th className="hidden md:table-cell">Customer</th>
                  <th>Method</th>
                  <th className="text-right">Amount</th>
                  <th className="hidden sm:table-cell text-right">Fee</th>
                  <th>Status</th>
                  <th className="hidden lg:table-cell">Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 6 }).map((_, index) => (
                      <tr key={index}>
                        <td colSpan={8}>
                          <div className="skeleton my-1 h-8 w-full" />
                        </td>
                      </tr>
                    ))
                  : data?.items.map((payment) => (
                      <tr
                        key={payment.id}
                        onClick={() => openDetail(payment)}
                        className="cursor-pointer border-base-100 text-[11.5px] hover:bg-teal-50/30"
                      >
                        <td>
                          <p className="font-medium">{payment.reference}</p>
                          <p className="max-w-[180px] truncate text-[9.5px] text-base-content/35">
                            {payment.description ?? truncateMiddle(payment.id, 8, 6)}
                          </p>
                        </td>
                        <td className="hidden md:table-cell">
                          <p className="text-[10.5px]">{payment.customer_name ?? "Guest"}</p>
                          <p className="text-[9px] text-base-content/35">
                            {payment.customer_email ?? "—"}
                          </p>
                        </td>
                        <td className="text-[10.5px] text-base-content/55">
                          {methodLabel(payment.method)}
                        </td>
                        <td className="text-right font-medium">{formatMoney(payment.amount_minor)}</td>
                        <td className="hidden text-right text-[10.5px] text-base-content/45 sm:table-cell">
                          {formatMoney(payment.fee_minor)}
                        </td>
                        <td>
                          <StatusBadge status={payment.status} />
                        </td>
                        <td className="hidden text-[10px] text-base-content/35 lg:table-cell">
                          {timeAgo(payment.created_at)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openDetail(payment);
                            }}
                            className="btn btn-ghost btn-xs"
                            aria-label="View payment"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                {!isLoading && data?.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center">
                      <CreditCard className="mx-auto h-7 w-7 text-base-content/20" />
                      <p className="mt-2 text-xs font-medium">No payments match those filters</p>
                      <p className="mt-1 text-[10.5px] text-base-content/40">
                        Create a payment link to run your first sandbox checkout.
                      </p>
                      <Link href="/dashboard/links" className="btn btn-primary btn-sm mt-3">
                        Create a link
                      </Link>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-base-200 px-4 py-3 text-[10.5px] text-base-content/40">
          <p>
            {data ? `${data.total} payments · page ${data.page} of ${totalPages}` : "Loading…"}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(value - 1, 1))}
              className="btn btn-ghost btn-xs gap-1"
            >
              <ArrowLeft className="h-3 w-3" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => Math.min(value + 1, totalPages))}
              className="btn btn-ghost btn-xs gap-1"
            >
              Next <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? selected.reference : "Payment"}
        description={selected ? formatDateTime(selected.created_at) : undefined}
        wide
        footer={
          selected ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setRefundOpen((value) => !value);
                  setRefundAmount((refundable / 100).toFixed(2));
                }}
                className="btn btn-outline btn-sm gap-1.5"
                disabled={refundable <= 0}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Refund
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="btn btn-primary btn-sm"
              >
                Close
              </button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-base-200/50 p-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-base-content/35">
                  Amount
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">
                  {formatMoney(selected.amount_minor)}
                </p>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  Fee {formatMoney(selected.fee_minor)} · Net {formatMoney(selected.net_minor)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.status} />
                {selected.checkout_url && selected.status === "created" ? (
                  <a
                    href={selected.checkout_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-ghost btn-xs gap-1 text-teal-700"
                  >
                    Checkout <ArrowUpRight className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Payment ID", selected.id],
                ["Reference", selected.reference],
                ["Method", methodLabel(selected.method)],
                ["Channel", selected.channel ?? "—"],
                ["Customer", selected.customer_name ?? "Guest"],
                ["Email", selected.customer_email ?? "—"],
                ["Risk score", `${selected.risk_score} / 100`],
                ["Refunded", formatMoney(selected.refunded_minor)],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border border-base-200 p-2.5">
                  <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                    {String(label)}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="truncate text-[11px] font-medium">{String(value)}</p>
                    {label === "Payment ID" ? (
                      <CopyButton value={String(value)} iconOnly />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {selected.risk_flags.length ? (
              <div className="flex flex-wrap gap-1.5">
                {selected.risk_flags.map((flag) => (
                  <span key={flag} className="badge badge-warning badge-sm border-0">
                    {flag}
                  </span>
                ))}
              </div>
            ) : null}

            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold">Timeline</h3>
                <span className="text-[9.5px] text-base-content/35">
                  {detail?.events.length ?? 0} events
                </span>
              </div>
              <div className="mt-2 space-y-0 border-l border-base-300 pl-4">
                {(detail?.events ?? []).map((event) => (
                  <div key={event.id} className="relative pb-3">
                    <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full border-2 border-white bg-teal-600" />
                    <p className="text-[10.5px] font-medium">{event.type}</p>
                    <p className="text-[9px] text-base-content/35">
                      {formatDateTime(event.created_at)}
                    </p>
                  </div>
                ))}
                {!detail ? (
                  <p className="pb-3 text-[10.5px] text-base-content/35">Loading timeline…</p>
                ) : null}
              </div>
            </div>

            {refundOpen ? (
              <div className="rounded-xl border border-teal-700/20 bg-teal-50/40 p-3.5">
                <p className="text-xs font-semibold text-teal-900">Refund this payment</p>
                <p className="mt-0.5 text-[10.5px] text-teal-900/60">
                  Refundable {formatMoney(refundable)}. The fee is reversed proportionally.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.2fr]">
                  <label className="block">
                    <span className="mb-1 block text-[9.5px] font-medium text-teal-900/60">
                      Amount (BDT)
                    </span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={refundAmount}
                      onChange={(event) => setRefundAmount(event.target.value)}
                      className="input input-bordered input-sm w-full bg-white text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[9.5px] font-medium text-teal-900/60">
                      Reason
                    </span>
                    <input
                      value={refundReason}
                      onChange={(event) => setRefundReason(event.target.value)}
                      placeholder="Customer return"
                      className="input input-bordered input-sm w-full bg-white text-xs"
                    />
                  </label>
                </div>
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void submitRefund()}
                    disabled={refunding}
                    className="btn btn-primary btn-xs gap-1.5"
                  >
                    {refunding ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                    {refunding ? "Processing…" : "Process refund"}
                  </button>
                </div>
              </div>
            ) : null}

            {(detail?.refunds.length ?? 0) > 0 ? (
              <div>
                <h3 className="text-xs font-semibold">Refunds</h3>
                <div className="mt-2 space-y-1.5">
                  {detail?.refunds.map((refund) => (
                    <div
                      key={refund.id}
                      className="flex items-center justify-between rounded-lg border border-base-200 px-3 py-2 text-[10.5px]"
                    >
                      <div>
                        <p className="font-medium">{formatMoney(refund.amount_minor)}</p>
                        <p className="text-[9px] text-base-content/35">
                          {refund.reason ?? "No reason"} · {formatDateTime(refund.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={refund.status} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-2 py-10 text-sm text-base-content/40">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading payment…
          </div>
        )}
      </Modal>
    </div>
  );
}
