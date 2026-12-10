"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  Landmark,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import type { Balance, DashboardOverview, SeriesPoint, Settlement } from "@/lib/types";
import {
  formatMoney,
  formatMoneyShort,
  methodLabel,
  timeAgo,
  truncateMiddle,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { VolumeChart } from "@/components/dashboard/volume-chart";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";
import { Stagger, StaggerItem } from "@/components/motion/reveal";

const speeds = [
  { value: "t0", label: "T+0", hint: "Instant, risk-based" },
  { value: "t1", label: "T+1", hint: "Standard next day" },
  { value: "t2", label: "T+2", hint: "High-risk / reserve" },
];

export default function DashboardPage() {
  const { merchant } = useAuth();
  const { data, error, isLoading, mutate } = useApi<DashboardOverview>("/dashboard/overview");
  const { data: balance, mutate: mutateBalance } = useApi<Balance>("/merchants/me/balance");
  const [days, setDays] = useState(14);
  const { data: seriesData, mutate: mutateSeries } = useApi<SeriesPoint[]>(
    `/dashboard/series?days=${days}`,
  );
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [speed, setSpeed] = useState("t1");
  const [creating, setCreating] = useState(false);

  const firstName = (merchant?.display_name ?? "there").split(" ")[0];
  const dateLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const series = seriesData ?? data?.series ?? [];
  const sparkVolume = series.map((point) => point.volume_minor);
  const sparkFees = series.map((point) => point.fees_minor);

  async function createSettlement() {
    setCreating(true);
    try {
      const result = await apiFetch<Settlement>("/settlements", {
        method: "POST",
        body: JSON.stringify({ speed }),
      });
      if (result.status === "failed") {
        toast.warning("Settlement created but the anchor failed", {
          description: result.failure_reason ?? "An operator can retry the anchor from the admin console.",
        });
      } else {
        toast.success("Settlement batch created", {
          description: `${result.item_count} payments · ${formatMoney(result.net_minor)} · ${
            result.chain_mode === "rpc" ? "anchored on-chain" : "simulated anchor"
          }`,
        });
      }
      setSettlementOpen(false);
      await Promise.all([mutate(), mutateBalance(), mutateSeries()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Unable to create settlement");
    } finally {
      setCreating(false);
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-error/20 bg-white p-8 text-center">
        <CircleAlert className="mx-auto h-8 w-8 text-error/60" />
        <h2 className="mt-3 text-sm font-semibold">Dashboard unavailable</h2>
        <p className="mt-1 text-xs text-base-content/50">{error?.message ?? "Try again."}</p>
        <button onClick={() => void mutate()} className="btn btn-primary btn-sm mt-4">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {data.merchant_status !== "active" || data.kyc_status !== "approved" ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 h-4 w-4 text-amber-600" />
            <div>
              <p className="text-xs font-semibold text-amber-900">Complete your merchant review</p>
              <p className="text-[11px] text-amber-800/70">
                Submit your KYB documents to unlock live settlement and payouts.
              </p>
            </div>
          </div>
          <Link href="/dashboard/settings" className="btn btn-sm btn-outline border-amber-300 text-amber-900">
            Complete review
          </Link>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium text-base-content/40">{dateLabel}</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em]">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-xs text-base-content/45">
            {data.payment_count_30d} payments processed in the last 30 days.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/links" className="btn btn-outline btn-sm gap-1.5 bg-white">
            <Link2 className="h-3.5 w-3.5" /> Payment link
          </Link>
          <button
            type="button"
            onClick={() => setSettlementOpen(true)}
            className="btn btn-primary btn-sm gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" /> New settlement
          </button>
        </div>
      </div>

      <Stagger className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem className="h-full">
          <KpiCard
            label="Volume · 30d"
            value={formatMoneyShort(data.volume_minor_30d)}
            icon={TrendingUp}
            spark={sparkVolume}
            hint={`${formatMoney(data.volume_minor_30d)} gross`}
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <KpiCard
            label="Net revenue · 30d"
            value={formatMoneyShort(data.net_revenue_minor_30d)}
            icon={Wallet}
            tone="emerald"
            spark={sparkFees}
            hint="Fees retained after refunds"
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <KpiCard
            label="Success rate"
            value={`${data.success_rate.toFixed(1)}%`}
            icon={CheckCircle2}
            tone="sky"
            hint={`${data.payment_count_30d} captured payments`}
          />
        </StaggerItem>
        <StaggerItem className="h-full">
          <KpiCard
            label="Pending settlement"
            value={formatMoneyShort(data.pending_settlement_minor)}
            icon={Clock}
            tone="amber"
            hint={`${data.anchored_batches} batches anchored`}
          />
        </StaggerItem>
      </Stagger>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">Payment volume</h3>
                  <span className="badge badge-ghost badge-xs">Sandbox</span>
                </div>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  Captured volume and fees over time
                </p>
              </div>
              <div className="flex rounded-lg border border-base-300 bg-base-100 p-0.5">
                {[7, 14, 30].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setDays(value)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[10px] font-medium transition",
                      days === value
                        ? "bg-white text-teal-700 shadow-sm"
                        : "text-base-content/40 hover:text-base-content/70",
                    )}
                  >
                    {value}d
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <VolumeChart data={series} />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
            <div className="flex items-center justify-between px-4 py-4 sm:px-5">
              <div>
                <h3 className="text-sm font-semibold">Recent payments</h3>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  Latest checkouts across your stores
                </p>
              </div>
              <Link
                href="/dashboard/payments"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:text-teal-800"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr className="border-base-200 text-[9.5px] uppercase tracking-wider text-base-content/35">
                    <th>Reference</th>
                    <th className="hidden sm:table-cell">Customer</th>
                    <th>Method</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                    <th className="hidden md:table-cell">When</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_payments.map((payment) => (
                    <tr key={payment.id} className="border-base-100 text-[11.5px] hover:bg-base-200/40">
                      <td>
                        <Link
                          href={`/dashboard/payments?q=${encodeURIComponent(payment.reference)}`}
                          className="font-medium text-base-content/80 hover:text-teal-700"
                        >
                          {payment.reference}
                        </Link>
                        <p className="max-w-[150px] truncate text-[9.5px] text-base-content/35">
                          {payment.description ?? "—"}
                        </p>
                      </td>
                      <td className="hidden sm:table-cell">
                        <p className="text-[10.5px]">{payment.customer_name ?? "Guest"}</p>
                        <p className="text-[9px] text-base-content/35">
                          {payment.customer_email ?? "No email"}
                        </p>
                      </td>
                      <td className="text-[10.5px] text-base-content/55">
                        {methodLabel(payment.method)}
                      </td>
                      <td className="text-right">
                        <p className="font-medium">{formatMoney(payment.amount_minor)}</p>
                        <p className="text-[9px] text-base-content/35">
                          fee {formatMoney(payment.fee_minor)}
                        </p>
                      </td>
                      <td>
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="hidden text-[10px] text-base-content/35 md:table-cell">
                        {timeAgo(payment.created_at)}
                      </td>
                    </tr>
                  ))}
                  {data.recent_payments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-base-content/40">
                        No payments yet. Create a payment link to get started.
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
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">Settlement status</h3>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  Available {formatMoney(balance?.available_minor ?? 0)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettlementOpen(true)}
                className="btn btn-ghost btn-xs gap-1 text-teal-700"
              >
                <Plus className="h-3 w-3" /> New
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {data.settlements.map((settlement) => (
                <div
                  key={settlement.id}
                  className="rounded-xl border border-base-200 p-3 transition hover:border-teal-700/20 hover:bg-teal-50/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[10.5px] font-medium">
                        {truncateMiddle(settlement.batch_id, 10, 6)}
                      </p>
                      <p className="text-[9.5px] text-base-content/35">
                        {settlement.item_count} payments · {settlement.speed.toUpperCase()}
                      </p>
                    </div>
                    <StatusBadge status={settlement.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-[12px] font-semibold">{formatMoney(settlement.net_minor)}</p>
                    <Link
                      href="/dashboard/settlements"
                      className="inline-flex items-center gap-1 text-[9.5px] font-medium text-teal-700"
                    >
                      Details <ArrowUpRight className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                </div>
              ))}
              {data.settlements.length === 0 ? (
                <p className="rounded-xl bg-base-100 p-4 text-center text-[11px] text-base-content/40">
                  No settlement batches yet.
                </p>
              ) : null}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-base-200 pt-3">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  Available
                </p>
                <p className="text-[11.5px] font-semibold">
                  {formatMoney(balance?.available_minor ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  In settlement
                </p>
                <p className="text-[11.5px] font-semibold">
                  {formatMoney(balance?.in_settlement_minor ?? 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-ink p-4 text-white sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold">Settlement proof</p>
                  <p className="text-[9.5px] text-white/35">
                    {data.chain.mode === "rpc" ? "Permissioned chain" : "Simulated anchors"}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  data.chain.healthy ? "bg-emerald-400 pulse-dot" : "bg-amber-400",
                )}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-white/5 p-2.5">
                <p className="text-[9px] text-white/35">Batches</p>
                <p className="mt-0.5 text-sm font-semibold">{data.anchored_batches}</p>
              </div>
              <div className="rounded-lg bg-white/5 p-2.5">
                <p className="text-[9px] text-white/35">Chain ID</p>
                <p className="mono mt-0.5 text-[11px]">{data.chain.chain_id ?? "—"}</p>
              </div>
            </div>
            <p className="mt-3 line-clamp-2 text-[9.5px] leading-4 text-white/35">
              {data.chain.message}
            </p>
            <Link
              href="/verify"
              className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 hover:text-emerald-200"
            >
              Verify a proof <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-50 text-amber-700">
                  <Landmark className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold">Escrow locked</p>
                  <p className="text-[9.5px] text-base-content/35">Funded + disputed orders</p>
                </div>
              </div>
              <Sparkles className="h-3.5 w-3.5 text-base-content/20" />
            </div>
            <p className="mt-3 text-xl font-semibold tracking-tight">
              {formatMoney(data.escrow_locked_minor)}
            </p>
            <Link
              href="/dashboard/escrow"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-teal-700"
            >
              Manage escrow <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => void Promise.all([mutate(), mutateBalance(), mutateSeries()])}
            className="btn btn-ghost btn-xs w-full gap-1.5 text-base-content/35"
          >
            <RefreshCw className="h-3 w-3" /> Refresh data
          </button>
        </div>
      </div>

      <Modal
        open={settlementOpen}
        onClose={() => setSettlementOpen(false)}
        title="Create a settlement batch"
        description="All eligible captured payments are grouped into one bank payout and anchored on-chain."
        footer={
          <>
            <button
              type="button"
              onClick={() => setSettlementOpen(false)}
              className="btn btn-ghost btn-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void createSettlement()}
              disabled={creating}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Landmark className="h-3.5 w-3.5" />}
              {creating ? "Creating…" : "Create settlement"}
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
                  : "border-base-300 bg-white hover:border-base-300",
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
          T+0 includes all captured payments. T+1 waits 24 hours; T+2 waits 48 hours. The batch
          gets a Merkle root and a bank payout reference.
        </div>
      </Modal>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div className="space-y-2">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-7 w-56" />
        </div>
        <div className="skeleton h-8 w-32" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="skeleton h-[340px] rounded-2xl" />
          <div className="skeleton h-[260px] rounded-2xl" />
        </div>
        <div className="space-y-4">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-40 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
