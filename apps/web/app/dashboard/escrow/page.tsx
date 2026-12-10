"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  Loader2,
  Plus,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DashboardOverview,
  Escrow,
  Escrow as EscrowType,
  Paginated,
} from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatMoney, timeAgo, truncateMiddle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";
import { CopyButton } from "@/components/copy-button";

type EscrowDetail = EscrowType & {
  disputes?: { id: string; reason: string; status: string; created_at: string; resolution_notes?: string | null }[];
};

export default function EscrowPage() {
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [form, setForm] = useState({
    order_id: "",
    buyer_name: "",
    buyer_email: "",
    seller_name: "",
    seller_email: "",
    amount: "",
    fee: "",
    release_after_hours: "24",
  });

  const { data, error, isLoading, mutate } = useApi<Paginated<Escrow>>("/escrows?page_size=50");
  const { data: overview, mutate: mutateOverview } = useApi<DashboardOverview>("/dashboard/overview");
  const { data: detail, mutate: mutateDetail } = useApi<EscrowDetail>(
    selectedId ? `/escrows/${selectedId}` : null,
  );

  const escrows = data?.items ?? [];
  const locked = overview?.escrow_locked_minor ?? 0;
  const fundedCount = escrows.filter((item) => item.status === "funded").length;
  const disputedCount = escrows.filter((item) => item.status === "disputed").length;

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function createEscrow() {
    if (!form.order_id || !form.buyer_name || !form.seller_name || !form.amount) {
      toast.error("Order, buyer, seller and amount are required");
      return;
    }
    setCreating(true);
    try {
      const amount = Math.round(Number(form.amount) * 100);
      const fee = Math.round(Number(form.fee || "0") * 100);
      await apiFetch("/escrows", {
        method: "POST",
        body: JSON.stringify({
          order_id: form.order_id,
          buyer_name: form.buyer_name,
          buyer_email: form.buyer_email || undefined,
          seller_name: form.seller_name,
          seller_email: form.seller_email || undefined,
          amount_minor: amount,
          fee_minor: fee,
          release_after_hours: Number(form.release_after_hours),
        }),
      });
      toast.success("Escrow funded", {
        description: `${formatMoney(amount)} locked for ${form.order_id}.`,
      });
      setCreateOpen(false);
      setForm({
        order_id: "",
        buyer_name: "",
        buyer_email: "",
        seller_name: "",
        seller_email: "",
        amount: "",
        fee: "",
        release_after_hours: "24",
      });
      await Promise.all([mutate(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create escrow");
    } finally {
      setCreating(false);
    }
  }

  async function runAction(kind: "release" | "refund") {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      await apiFetch(`/escrows/${selectedId}/${kind}`, {
        method: "POST",
        body: kind === "refund" ? JSON.stringify({}) : undefined,
      });
      toast.success(kind === "release" ? "Escrow released to seller" : "Escrow refunded to buyer");
      await Promise.all([mutate(), mutateDetail(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : `Could not ${kind} escrow`);
    } finally {
      setActionLoading(false);
    }
  }

  async function submitDispute() {
    if (!selectedId || disputeReason.trim().length < 5) {
      toast.error("Describe the dispute in at least 5 characters");
      return;
    }
    setActionLoading(true);
    try {
      await apiFetch(`/escrows/${selectedId}/dispute`, {
        method: "POST",
        body: JSON.stringify({ reason: disputeReason.trim() }),
      });
      toast.success("Dispute opened", { description: "An ops reviewer will resolve it." });
      setDisputeOpen(false);
      setDisputeReason("");
      await Promise.all([mutate(), mutateDetail(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not open dispute");
    } finally {
      setActionLoading(false);
    }
  }

  async function resolveEscrow(release: boolean) {
    if (!selectedId) return;
    setActionLoading(true);
    try {
      await apiFetch(`/escrows/${selectedId}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          release_to_seller: release,
          notes: release ? "Released by admin review" : "Refunded by admin review",
        }),
      });
      toast.success(release ? "Dispute resolved for seller" : "Dispute resolved for buyer");
      await Promise.all([mutate(), mutateDetail(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not resolve dispute");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Marketplace escrow</h2>
          <p className="mt-1 text-xs text-base-content/45">
            Protect buyer funds until delivery. Release, refund or dispute with a recorded trail.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn btn-primary btn-sm gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" /> New escrow
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Locked funds", value: formatMoney(locked), hint: "Funded + disputed orders", icon: ShieldCheck },
          { label: "Active funded", value: String(fundedCount), hint: "Awaiting release or refund", icon: Clock },
          { label: "Open disputes", value: String(disputedCount), hint: "Need an ops decision", icon: CircleAlert },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-base-300 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-base-content/40">
                {card.label}
              </p>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-teal-50 text-teal-700">
                <card.icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-lg font-semibold tracking-tight">{card.value}</p>
            <p className="mt-0.5 text-[9.5px] text-base-content/35">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
        <div className="flex items-center justify-between border-b border-base-200 p-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold">Escrow orders</h3>
            <span className="badge badge-ghost badge-xs">{data?.total ?? 0}</span>
          </div>
          <span className="text-[9.5px] text-base-content/35">Sandbox · simulated settlement</span>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-error">Could not load escrows</p>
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
                  <th>Order</th>
                  <th className="hidden sm:table-cell">Buyer → Seller</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="hidden md:table-cell">Release</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <tr key={index}>
                        <td colSpan={6}>
                          <div className="skeleton my-1 h-8 w-full" />
                        </td>
                      </tr>
                    ))
                  : escrows.map((escrow) => (
                      <tr
                        key={escrow.id}
                        onClick={() => setSelectedId(escrow.id)}
                        className="cursor-pointer border-base-100 text-[11.5px] hover:bg-teal-50/30"
                      >
                        <td>
                          <p className="font-medium">{escrow.order_id}</p>
                          <p className="mono text-[9px] text-base-content/35">
                            {truncateMiddle(escrow.onchain_order_id, 10, 6)}
                          </p>
                        </td>
                        <td className="hidden sm:table-cell text-[10px] text-base-content/50">
                          {escrow.buyer_name} → {escrow.seller_name}
                        </td>
                        <td className="text-right">
                          <p className="font-medium">{formatMoney(escrow.amount_minor)}</p>
                          <p className="text-[9px] text-base-content/35">
                            fee {formatMoney(escrow.fee_minor)}
                          </p>
                        </td>
                        <td>
                          <StatusBadge status={escrow.status} />
                        </td>
                        <td className="hidden text-[10px] text-base-content/35 md:table-cell">
                          {formatDateTime(escrow.release_after)}
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(escrow.id);
                            }}
                            className="btn btn-ghost btn-xs"
                            aria-label="View escrow"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                {!isLoading && escrows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center">
                      <ShieldCheck className="mx-auto h-7 w-7 text-base-content/20" />
                      <p className="mt-2 text-xs font-medium">No escrow orders yet</p>
                      <p className="mt-1 text-[10.5px] text-base-content/40">
                        Create an escrow to hold marketplace funds.
                      </p>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Fund a marketplace escrow"
        description="The buyer's funds are locked until the release rule or an arbiter decision."
        wide
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void createEscrow()}
              disabled={creating}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              {creating ? "Funding…" : "Fund escrow"}
            </button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ["order_id", "Order ID", "ESC-1050"],
            ["buyer_name", "Buyer name", "Ayesha Rahman"],
            ["buyer_email", "Buyer email (optional)", "buyer@example.com"],
            ["seller_name", "Seller name", "Dhaka Craft"],
            ["seller_email", "Seller email (optional)", "seller@example.com"],
          ].map(([field, label, placeholder]) => (
            <label key={field} className={cn("block", field === "order_id" && "sm:col-span-2")}>
              <span className="mb-1 block text-[10px] font-medium text-base-content/55">{label}</span>
              <input
                value={form[field as keyof typeof form]}
                onChange={(event) => update(field as keyof typeof form, event.target.value)}
                placeholder={placeholder}
                className="input input-bordered input-sm w-full bg-white text-xs"
              />
            </label>
          ))}
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">Amount (BDT)</span>
            <input
              type="number"
              min="1"
              step="0.01"
              value={form.amount}
              onChange={(event) => update("amount", event.target.value)}
              placeholder="12500.00"
              className="input input-bordered input-sm w-full bg-white text-xs"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">Fee (BDT)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.fee}
              onChange={(event) => update("fee", event.target.value)}
              placeholder="250.00"
              className="input input-bordered input-sm w-full bg-white text-xs"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Release after
            </span>
            <select
              value={form.release_after_hours}
              onChange={(event) => update("release_after_hours", event.target.value)}
              className="select select-bordered select-sm w-full bg-white text-xs"
            >
              <option value="0">Immediately (sandbox)</option>
              <option value="24">24 hours</option>
              <option value="72">72 hours</option>
              <option value="168">7 days</option>
            </select>
          </label>
        </div>
        <p className="mt-3 rounded-xl bg-base-200/60 p-3 text-[10.5px] leading-5 text-base-content/50">
          In production the fiat leg sits in a Trust and Settlement Account; the on-chain escrow
          mirrors the state. Release is blocked until the release time when connected to a real chain.
        </p>
      </Modal>

      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail ? `Escrow ${detail.order_id}` : "Escrow"}
        description={detail ? `${detail.buyer_name} → ${detail.seller_name}` : "Loading escrow…"}
        wide
        footer={
          detail ? (
            <>
              {detail.status === "funded" ? (
                <>
                  <button
                    type="button"
                    onClick={() => void runAction("refund")}
                    disabled={actionLoading}
                    className="btn btn-outline btn-sm gap-1.5"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Refund buyer
                  </button>
                  <button
                    type="button"
                    onClick={() => void runAction("release")}
                    disabled={actionLoading}
                    className="btn btn-primary btn-sm gap-1.5"
                  >
                    {actionLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Release to seller
                  </button>
                </>
              ) : null}
              {detail.status === "disputed" && (user?.role === "admin" || user?.role === "ops") ? (
                <>
                  <button
                    type="button"
                    onClick={() => void resolveEscrow(false)}
                    disabled={actionLoading}
                    className="btn btn-outline btn-sm"
                  >
                    Refund buyer
                  </button>
                  <button
                    type="button"
                    onClick={() => void resolveEscrow(true)}
                    disabled={actionLoading}
                    className="btn btn-primary btn-sm"
                  >
                    Release to seller
                  </button>
                </>
              ) : null}
              <button onClick={() => setSelectedId(null)} className="btn btn-ghost btn-sm">
                Close
              </button>
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <span className="badge badge-ghost badge-sm border-0">
                {detail.chain_mode === "rpc" ? "On-chain escrow" : "Simulated escrow"}
              </span>
              <span className="text-[10px] text-base-content/35">
                Funded {formatDateTime(detail.funded_at)}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Amount", formatMoney(detail.amount_minor)],
                ["Fee", formatMoney(detail.fee_minor)],
                ["Release after", formatDateTime(detail.release_after)],
                ["Created", formatDateTime(detail.created_at)],
                ["On-chain order", truncateMiddle(detail.onchain_order_id, 12, 8)],
                ["Funding tx", detail.funding_tx_hash ? truncateMiddle(detail.funding_tx_hash, 12, 8) : "—"],
                ["Buyer", detail.buyer_name],
                ["Seller", detail.seller_name],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg border border-base-200 p-2.5">
                  <p className="text-[9px] uppercase tracking-wider text-base-content/35">{label}</p>
                  <p className="mt-0.5 truncate text-[10.5px] font-medium">{value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-base-200 p-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-medium text-base-content/55">Release rule</p>
                <Clock className="h-3.5 w-3.5 text-base-content/30" />
              </div>
              <p className="mt-1 text-[10.5px] text-base-content/45">
                {detail.status === "funded"
                  ? `Releasable ${timeAgo(detail.release_after)}. A dispute can be opened until release.`
                  : detail.status === "released"
                    ? "Released to the seller. The ledger credited the merchant payable."
                    : detail.status === "refunded"
                      ? "Refunded to the buyer. The ledger reversed the escrow liability."
                      : detail.status === "disputed"
                        ? "Awaiting an arbiter decision. Funds remain locked."
                        : "Resolved. See resolution details below."}
              </p>
            </div>

            {detail.disputes && detail.disputes.length > 0 ? (
              <div>
                <h3 className="text-xs font-semibold">Disputes</h3>
                <div className="mt-2 space-y-2">
                  {detail.disputes.map((dispute) => (
                    <div key={dispute.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10.5px] font-medium text-amber-900">{dispute.status}</p>
                        <span className="text-[9px] text-amber-800/50">
                          {formatDateTime(dispute.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 text-[10.5px] leading-5 text-amber-900/70">
                        {dispute.reason}
                      </p>
                      {dispute.resolution_notes ? (
                        <p className="mt-1 text-[9.5px] text-amber-900/50">
                          Resolution: {dispute.resolution_notes}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.status === "funded" && !disputeOpen ? (
              <button
                type="button"
                onClick={() => setDisputeOpen(true)}
                className="btn btn-outline btn-sm w-full gap-1.5 border-amber-300 text-amber-800"
              >
                <CircleAlert className="h-3.5 w-3.5" /> Open a dispute
              </button>
            ) : null}

            {disputeOpen ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <p className="text-[10.5px] font-semibold text-amber-900">What went wrong?</p>
                <textarea
                  value={disputeReason}
                  onChange={(event) => setDisputeReason(event.target.value)}
                  rows={3}
                  placeholder="Describe the issue, attach evidence in production…"
                  className="textarea textarea-bordered mt-2 w-full bg-white text-xs"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDisputeOpen(false)}
                    className="btn btn-ghost btn-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void submitDispute()}
                    disabled={actionLoading}
                    className="btn btn-warning btn-xs gap-1"
                  >
                    {actionLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                    Submit dispute
                  </button>
                </div>
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2">
              <CopyButton value={detail.onchain_order_id} label="Copy on-chain ID" />
              <Link
                href="/dashboard/settings"
                className="text-[10px] font-medium text-teal-700"
              >
                Escrow settings
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 py-10 text-sm text-base-content/40">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading escrow…
          </div>
        )}
      </Modal>
    </div>
  );
}
