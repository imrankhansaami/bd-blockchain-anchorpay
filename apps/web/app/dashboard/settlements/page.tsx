"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  Landmark,
  Loader2,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import type { Balance, Paginated, Settlement, SettlementDetail, SettlementProof } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatDateTime, formatMoney, truncateMiddle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";
import { CopyButton } from "@/components/copy-button";
import { ProofView } from "@/components/proof-view";

const speeds = [
  { value: "t0", label: "T+0", hint: "Instant, risk-based" },
  { value: "t1", label: "T+1", hint: "Standard next day" },
  { value: "t2", label: "T+2", hint: "High-risk / reserve" },
];

const statuses = ["", "anchored", "paid", "pending", "failed"];

export default function SettlementsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [speed, setSpeed] = useState("t1");
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [proof, setProof] = useState<SettlementProof | null>(null);
  const [proofLoading, setProofLoading] = useState(false);

  const { data, error, isLoading, mutate } = useApi<Paginated<Settlement>>(
    `/settlements?page=${page}&page_size=20${status ? `&status=${status}` : ""}`,
  );
  const { data: balance, mutate: mutateBalance } = useApi<Balance>("/merchants/me/balance");
  const { data: detail } = useApi<SettlementDetail>(selectedId ? `/settlements/${selectedId}` : null);

  const totalPages = data ? Math.max(Math.ceil(data.total / data.page_size), 1) : 1;

  async function createSettlement() {
    setCreating(true);
    try {
      const result = await apiFetch<Settlement>("/settlements", {
        method: "POST",
        body: JSON.stringify({ speed }),
      });
      if (result.status === "failed") {
        toast.warning("Batch created; anchor failed", {
          description: result.failure_reason ?? "Ops can retry from the admin console.",
        });
      } else {
        toast.success("Settlement batch created", {
          description: `${result.item_count} payments · ${formatMoney(result.net_minor)}`,
        });
      }
      setCreateOpen(false);
      await Promise.all([mutate(), mutateBalance()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Unable to create settlement");
    } finally {
      setCreating(false);
    }
  }

  async function loadProof(settlementId: string, paymentId: string) {
    setProofLoading(true);
    try {
      const result = await apiFetch<SettlementProof>(
        `/settlements/${settlementId}/proof/${paymentId}`,
      );
      setProof(result);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load proof");
    } finally {
      setProofLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Settlements</h2>
          <p className="mt-1 text-xs text-base-content/45">
            Bank payout batches with Merkle proofs, not spreadsheets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn btn-primary btn-sm gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" /> Create settlement
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Available to settle",
            value: formatMoney(balance?.available_minor ?? 0),
            icon: Landmark,
            hint: "Merchant payable balance",
          },
          {
            label: "In settlement",
            value: formatMoney(balance?.in_settlement_minor ?? 0),
            icon: Clock,
            hint: "Anchored, awaiting bank payout",
          },
          {
            label: "Lifetime net",
            value: formatMoney(balance?.lifetime_net_minor ?? 0),
            icon: CheckCircle2,
            hint: "Captured minus refunds",
          },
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-base-200 p-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold">Batches</h3>
            <span className="badge badge-ghost badge-xs">{data?.total ?? 0}</span>
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="select select-bordered select-sm bg-base-100 text-[11px]"
            aria-label="Filter settlements"
          >
            {statuses.map((value) => (
              <option key={value || "all"} value={value}>
                {value ? value.charAt(0).toUpperCase() + value.slice(1) : "All statuses"}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-error">Could not load settlements</p>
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
                  <th>Batch</th>
                  <th>Period</th>
                  <th className="text-right">Net</th>
                  <th className="hidden sm:table-cell text-right">Items</th>
                  <th>Status</th>
                  <th className="hidden lg:table-cell">Anchor</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <tr key={index}>
                        <td colSpan={7}>
                          <div className="skeleton my-1 h-8 w-full" />
                        </td>
                      </tr>
                    ))
                  : data?.items.map((settlement) => (
                      <tr
                        key={settlement.id}
                        onClick={() => setSelectedId(settlement.id)}
                        className="cursor-pointer border-base-100 text-[11.5px] hover:bg-teal-50/30"
                      >
                        <td>
                          <p className="mono text-[10.5px] font-medium">
                            {truncateMiddle(settlement.batch_id, 12, 8)}
                          </p>
                          <p className="text-[9px] uppercase tracking-wide text-base-content/35">
                            {settlement.speed.toUpperCase()} · {formatDateTime(settlement.created_at)}
                          </p>
                        </td>
                        <td className="text-[10px] text-base-content/45">
                          {formatDateTime(settlement.period_start)}
                          <br />
                          {formatDateTime(settlement.period_end)}
                        </td>
                        <td className="text-right font-medium">{formatMoney(settlement.net_minor)}</td>
                        <td className="hidden text-right text-[10.5px] text-base-content/45 sm:table-cell">
                          {settlement.item_count}
                        </td>
                        <td>
                          <StatusBadge status={settlement.status} />
                        </td>
                        <td className="hidden lg:table-cell">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px]",
                              settlement.chain_mode === "rpc"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-base-100 text-base-content/40",
                            )}
                          >
                            <ShieldCheck className="h-2.5 w-2.5" />
                            {settlement.chain_mode === "rpc" ? "On-chain" : "Simulated"}
                          </span>
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedId(settlement.id);
                            }}
                            className="btn btn-ghost btn-xs"
                            aria-label="View settlement"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                {!isLoading && data?.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <Landmark className="mx-auto h-7 w-7 text-base-content/20" />
                      <p className="mt-2 text-xs font-medium">No settlement batches yet</p>
                      <p className="mt-1 text-[10.5px] text-base-content/40">
                        Capture a payment, then create a T+0 batch.
                      </p>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-base-200 px-4 py-3 text-[10.5px] text-base-content/40">
          <p>
            {data ? `${data.total} batches · page ${data.page} of ${totalPages}` : "Loading…"}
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
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a settlement batch"
        description="Group eligible captured payments into a bank payout and anchor the batch."
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void createSettlement()}
              disabled={creating}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Landmark className="h-3.5 w-3.5" />}
              {creating ? "Creating…" : "Create batch"}
            </button>
          </>
        }
      >
        <div className="space-y-2">
          {speeds.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSpeed(option.value)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl border p-3 text-left transition",
                speed === option.value
                  ? "border-teal-600 bg-teal-50/50"
                  : "border-base-300 bg-white",
              )}
            >
              <div>
                <p className="text-xs font-semibold">{option.label}</p>
                <p className="text-[10px] text-base-content/40">{option.hint}</p>
              </div>
              <span
                className={cn(
                  "h-3.5 w-3.5 rounded-full border",
                  speed === option.value ? "border-teal-600 bg-teal-600" : "border-base-300",
                )}
              />
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-base-200/60 p-3 text-[10.5px] leading-5 text-base-content/50">
          The batch gets a Merkle root, a bank payout reference and a permissioned-chain anchor.
          Failure leaves the batch retryable from the admin console.
        </div>
      </Modal>

      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail ? `Batch ${truncateMiddle(detail.batch_id, 12, 8)}` : "Settlement"}
        description={detail ? formatDateTime(detail.created_at) : "Loading batch…"}
        wide
        footer={
          detail ? (
            <>
              {detail.anchor_tx_hash ? (
                <CopyButton value={detail.anchor_tx_hash} label="Copy tx hash" />
              ) : null}
              <button onClick={() => setSelectedId(null)} className="btn btn-primary btn-sm">
                Close
              </button>
            </>
          ) : null
        }
      >
        {detail ? (
          <div className="space-y-4">
            {detail.status === "failed" ? (
              <div className="flex items-start gap-2 rounded-xl border border-error/20 bg-error/5 p-3 text-[11px] text-error">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Anchor failed</p>
                  <p className="mt-0.5 text-error/75">{detail.failure_reason ?? "Ops can retry this batch."}</p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ["Net", formatMoney(detail.net_minor)],
                ["Gross", formatMoney(detail.gross_minor)],
                ["Fees", formatMoney(detail.fee_minor)],
                ["Items", String(detail.item_count)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-base-200/60 p-3">
                  <p className="text-[9px] uppercase tracking-wider text-base-content/35">{label}</p>
                  <p className="mt-0.5 text-sm font-semibold">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-base-200 p-3">
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={detail.status} />
                  <span className="text-[10px] text-base-content/40">
                    {detail.chain_mode === "rpc" ? "On-chain anchor" : "Simulated anchor"}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-base-200 p-3">
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  Bank payout
                </p>
                <p className="mt-1 text-[11px] font-medium">
                  {detail.bank_reference ?? (detail.status === "paid" ? "Paid" : "Awaiting payout")}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-ink p-3.5 text-white">
              <div className="flex items-center justify-between">
                <p className="text-[9px] uppercase tracking-wider text-white/35">Merkle root</p>
                <CopyButton value={detail.merkle_root ?? ""} label="Copy" className="text-white/50 hover:text-white" />
              </div>
              <p className="mono mt-1 break-all text-[10px] text-emerald-200/80">
                {detail.merkle_root ?? "—"}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[9px] text-white/35">
                <span>Batch {truncateMiddle(detail.batch_id, 14, 8)}</span>
                <span>Block {detail.anchor_block ?? "—"}</span>
                <span>{detail.anchored_at ? formatDateTime(detail.anchored_at) : "Not anchored"}</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold">Payments in this batch</h3>
                <span className="text-[9.5px] text-base-content/35">
                  Click proof to verify
                </span>
              </div>
              <div className="mt-2 overflow-x-auto rounded-xl border border-base-200">
                <table className="table table-xs">
                  <thead>
                    <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                      <th>Payment</th>
                      <th className="text-right">Gross</th>
                      <th className="text-right">Fee</th>
                      <th className="text-right">Net</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {detail.items.map((item) => (
                      <tr key={item.id} className="text-[10.5px]">
                        <td className="mono">{truncateMiddle(item.payment_id, 10, 6)}</td>
                        <td className="text-right">{formatMoney(item.gross_minor)}</td>
                        <td className="text-right text-base-content/45">{formatMoney(item.fee_minor)}</td>
                        <td className="text-right font-medium">{formatMoney(item.net_minor)}</td>
                        <td className="text-right">
                          <button
                            type="button"
                            onClick={() => void loadProof(detail.id, item.payment_id)}
                            disabled={proofLoading}
                            className="btn btn-ghost btn-xs gap-1 text-teal-700"
                          >
                            {proofLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                            Proof
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[9.5px] text-base-content/40">
                Ledger posts the batch when the anchor succeeds. The bank payout is separate.
              </p>
              <Link
                href={`/verify?settlement=${detail.id}`}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-teal-700"
              >
                Public verifier <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 py-10 text-sm text-base-content/40">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading batch…
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(proof)}
        onClose={() => setProof(null)}
        title="Settlement proof"
        description="Recompute the Merkle root from the leaf and proof path."
        wide
      >
        {proof ? <ProofView proof={proof} /> : null}
      </Modal>
    </div>
  );
}
