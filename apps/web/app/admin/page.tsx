"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Landmark,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import type {
  AdminOverview,
  MerchantAdmin,
  Paginated,
  Settlement,
} from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatMoney, timeAgo, truncateMiddle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { StatusBadge } from "@/components/status-badge";

type AuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  actor_type: string;
  created_at: string;
};

type TrialBalance = {
  items: { code: string; name: string; type: string; balance_minor: number }[];
  debits_minor: number;
  credits_minor: number;
};

const tabs = ["Overview", "Merchants", "Settlements", "Ledger"] as const;
type Tab = (typeof tabs)[number];

export default function AdminPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "ops";
  const [tab, setTab] = useState<Tab>("Overview");

  const { data: overview, mutate: mutateOverview } = useApi<AdminOverview>(
    isAdmin ? "/admin/overview" : null,
  );
  const { data: merchants, mutate: mutateMerchants } = useApi<MerchantAdmin[]>(
    isAdmin ? "/admin/merchants" : null,
  );
  const { data: settlements, mutate: mutateSettlements } = useApi<Paginated<Settlement>>(
    isAdmin ? "/admin/settlements?page_size=20" : null,
  );
  const { data: audit } = useApi<AuditRow[]>(isAdmin ? "/admin/audit?limit=20" : null);
  const { data: trial, mutate: mutateTrial } = useApi<TrialBalance>(
    isAdmin ? "/admin/ledger/trial-balance" : null,
  );
  const [busy, setBusy] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-base-300 bg-white p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
        <h1 className="mt-3 text-lg font-semibold">Operations access required</h1>
        <p className="mt-1 text-xs leading-5 text-base-content/45">
          Sign in with an admin or ops account to review merchants, anchors and the ledger.
        </p>
        <Link href="/login" className="btn btn-primary btn-sm mt-5">
          Sign in as admin
        </Link>
        <p className="mt-3 text-[10px] text-base-content/35">
          Demo: admin@anchorpay.dev / Admin123! · BD Blockchain AnchorPay
        </p>
      </div>
    );
  }

  async function reviewMerchant(id: string, status: "active" | "suspended") {
    setBusy(id);
    try {
      await apiFetch(`/admin/merchants/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status, note: `Reviewed by ${user?.email}` }),
      });
      toast.success(`Merchant ${status === "active" ? "approved" : "suspended"}`);
      await Promise.all([mutateMerchants(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update merchant");
    } finally {
      setBusy(null);
    }
  }

  async function approveKyc(id: string) {
    setBusy(id);
    try {
      await apiFetch(`/admin/merchants/${id}/kyc`, {
        method: "PATCH",
        body: JSON.stringify({ kyc_status: "approved", note: "Documents verified" }),
      });
      toast.success("KYC approved");
      await Promise.all([mutateMerchants(), mutateOverview()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not approve KYC");
    } finally {
      setBusy(null);
    }
  }

  async function anchorSettlement(id: string) {
    setBusy(id);
    try {
      await apiFetch(`/admin/settlements/${id}/anchor`, { method: "POST" });
      toast.success("Settlement anchored");
      await Promise.all([mutateSettlements(), mutateOverview(), mutateTrial()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not anchor");
    } finally {
      setBusy(null);
    }
  }

  async function markPaid(id: string) {
    setBusy(id);
    try {
      await apiFetch(`/admin/settlements/${id}/paid`, { method: "POST" });
      toast.success("Marked paid");
      await Promise.all([mutateSettlements(), mutateOverview(), mutateTrial()]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not mark paid");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700">
            Restricted workspace
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Operations console</h2>
          <p className="mt-1 text-xs text-base-content/45">
            Merchant review, settlement anchors and the double-entry ledger.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="badge badge-warning badge-sm border-0">
            <LockKeyhole className="mr-1 h-3 w-3" /> {user?.role}
          </span>
          <button
            type="button"
            onClick={() => void Promise.all([mutateOverview(), mutateMerchants(), mutateSettlements(), mutateTrial()])}
            className="btn btn-outline btn-sm gap-1.5 bg-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-base-300 bg-white p-1">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[11px] font-medium transition",
              tab === item
                ? "bg-ink text-white"
                : "text-base-content/45 hover:bg-base-100 hover:text-base-content",
            )}
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "Overview" ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Merchants"
              value={String(overview?.merchants_total ?? 0)}
              icon={Users}
              hint={`${overview?.merchants_pending ?? 0} pending review`}
            />
            <KpiCard
              label="Volume · 30d"
              value={formatMoney(overview?.volume_minor_30d ?? 0)}
              icon={Wallet}
              tone="emerald"
              hint="All merchants"
            />
            <KpiCard
              label="Fees · 30d"
              value={formatMoney(overview?.fees_minor_30d ?? 0)}
              icon={Landmark}
              tone="sky"
              hint="Gross fee revenue"
            />
            <KpiCard
              label="Anchored batches"
              value={String(overview?.anchored_batches ?? 0)}
              icon={ShieldCheck}
              tone="amber"
              hint={`${overview?.settlements_pending ?? 0} awaiting payout`}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
              <div className="flex items-center justify-between border-b border-base-200 p-4">
                <div>
                  <h3 className="text-sm font-semibold">Recent merchants</h3>
                  <p className="text-[10px] text-base-content/40">Newest applications first</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab("Merchants")}
                  className="text-[10px] font-medium text-teal-700"
                >
                  View all
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                      <th>Merchant</th>
                      <th>Status</th>
                      <th>KYC</th>
                      <th className="text-right">Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview?.recent_merchants.map((merchant) => (
                      <tr key={merchant.id} className="text-[10.5px]">
                        <td>
                          <p className="font-medium">{merchant.display_name}</p>
                          <p className="text-[9px] text-base-content/35">{merchant.owner_email}</p>
                        </td>
                        <td>
                          <StatusBadge status={merchant.status} />
                        </td>
                        <td>
                          <StatusBadge status={merchant.kyc_status} />
                        </td>
                        <td className="text-right">{formatMoney(merchant.volume_minor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-base-300 bg-ink p-4 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold">Chain health</p>
                      <p className="text-[9px] text-white/35">
                        {overview?.chain.mode === "rpc" ? "Permissioned RPC" : "Simulated mode"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      overview?.chain.healthy ? "bg-emerald-400" : "bg-amber-400",
                    )}
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-white/5 p-2.5">
                    <p className="text-[9px] text-white/35">Chain ID</p>
                    <p className="mono mt-0.5 text-[11px]">{overview?.chain.chain_id ?? "—"}</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2.5">
                    <p className="text-[9px] text-white/35">Block</p>
                    <p className="mono mt-0.5 text-[11px]">{overview?.chain.block_number ?? "—"}</p>
                  </div>
                </div>
                <p className="mt-2 text-[9px] leading-4 text-white/35">{overview?.chain.message}</p>
                <Link href="/verify" className="mt-2 inline-flex items-center gap-1 text-[9.5px] text-emerald-300">
                  Public verifier <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              <div className="rounded-2xl border border-base-300 bg-white p-4">
                <h3 className="text-sm font-semibold">Recent audit</h3>
                <div className="mt-2 space-y-2">
                  {overview?.recent_audit.map((row) => (
                    <div key={row.id} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                      <div>
                        <p className="mono text-[9.5px] font-medium">{row.action}</p>
                        <p className="text-[9px] text-base-content/35">
                          {row.actor_type} · {timeAgo(row.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {!overview?.recent_audit.length ? (
                    <p className="text-[10px] text-base-content/35">No audit entries yet.</p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "Merchants" ? (
        <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
          <div className="flex items-center justify-between border-b border-base-200 p-4">
            <div>
              <h3 className="text-sm font-semibold">Merchant review</h3>
              <p className="text-[10px] text-base-content/40">
                Approve KYB, activate or suspend an account.
              </p>
            </div>
            <span className="badge badge-ghost badge-sm">
              {merchants?.filter((item) => item.status === "pending").length ?? 0} pending
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                  <th>Merchant</th>
                  <th>Status</th>
                  <th>KYC</th>
                  <th className="text-right">Volume</th>
                  <th className="text-right">Fees</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {merchants?.map((merchant) => (
                  <tr key={merchant.id} className="text-[10.5px]">
                    <td>
                      <p className="font-medium">{merchant.display_name}</p>
                      <p className="text-[9px] text-base-content/35">
                        {merchant.owner_email} · {merchant.business_type}
                      </p>
                    </td>
                    <td>
                      <StatusBadge status={merchant.status} />
                    </td>
                    <td>
                      <StatusBadge status={merchant.kyc_status} />
                    </td>
                    <td className="text-right">{formatMoney(merchant.volume_minor)}</td>
                    <td className="text-right text-base-content/45">{formatMoney(merchant.fees_minor)}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        {merchant.kyc_status !== "approved" ? (
                          <button
                            type="button"
                            disabled={busy === merchant.id}
                            onClick={() => void approveKyc(merchant.id)}
                            className="btn btn-success btn-xs gap-1"
                          >
                            {busy === merchant.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                            Approve
                          </button>
                        ) : null}
                        {merchant.status === "active" ? (
                          <button
                            type="button"
                            disabled={busy === merchant.id}
                            onClick={() => void reviewMerchant(merchant.id, "suspended")}
                            className="btn btn-ghost btn-xs text-error/70"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy === merchant.id}
                            onClick={() => void reviewMerchant(merchant.id, "active")}
                            className="btn btn-outline btn-xs"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "Settlements" ? (
        <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
          <div className="flex items-center justify-between border-b border-base-200 p-4">
            <div>
              <h3 className="text-sm font-semibold">Settlement operations</h3>
              <p className="text-[10px] text-base-content/40">
                Retry failed anchors and mark bank payouts.
              </p>
            </div>
            <span className="text-[10px] text-base-content/35">
              {settlements?.items.filter((item) => item.status === "anchored").length ?? 0} awaiting payout
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead>
                <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                  <th>Batch</th>
                  <th>Merchant</th>
                  <th className="text-right">Net</th>
                  <th>Status</th>
                  <th>Anchor</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {settlements?.items.map((settlement) => (
                  <tr key={settlement.id} className="text-[10.5px]">
                    <td>
                      <p className="mono text-[9.5px]">{truncateMiddle(settlement.batch_id, 10, 6)}</p>
                      <p className="text-[9px] text-base-content/35">
                        {settlement.item_count} items · {settlement.speed}
                      </p>
                    </td>
                    <td className="text-[9.5px] text-base-content/45">
                      {truncateMiddle(settlement.id, 8, 4)}
                    </td>
                    <td className="text-right font-medium">{formatMoney(settlement.net_minor)}</td>
                    <td>
                      <StatusBadge status={settlement.status} />
                    </td>
                    <td>
                      <span className="text-[9px] text-base-content/40">
                        {settlement.chain_mode === "rpc" ? "on-chain" : "simulated"}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        {settlement.status === "failed" || settlement.status === "pending" ? (
                          <button
                            type="button"
                            disabled={busy === settlement.id}
                            onClick={() => void anchorSettlement(settlement.id)}
                            className="btn btn-outline btn-xs gap-1"
                          >
                            {busy === settlement.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                            Anchor
                          </button>
                        ) : null}
                        {settlement.status === "anchored" ? (
                          <button
                            type="button"
                            disabled={busy === settlement.id}
                            onClick={() => void markPaid(settlement.id)}
                            className="btn btn-primary btn-xs gap-1"
                          >
                            {busy === settlement.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Landmark className="h-3 w-3" />}
                            Mark paid
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "Ledger" ? (
        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
            <div className="flex items-center justify-between border-b border-base-200 p-4">
              <h3 className="text-sm font-semibold">Trial balance</h3>
              <span className="text-[10px] text-base-content/35">Double-entry</span>
            </div>
            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                    <th>Account</th>
                    <th>Type</th>
                    <th className="text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {trial?.items.map((row) => (
                    <tr key={row.code} className="text-[10.5px]">
                      <td>
                        <p className="font-medium">{row.name}</p>
                        <p className="mono text-[9px] text-base-content/35">{row.code}</p>
                      </td>
                      <td className="capitalize text-base-content/45">{row.type}</td>
                      <td className="text-right font-medium">{formatMoney(row.balance_minor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-base-200 p-3 text-[10.5px]">
              <span className="text-base-content/40">Assets = liabilities + revenue</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 font-medium",
                  trial && trial.debits_minor === trial.credits_minor
                    ? "text-emerald-700"
                    : "text-error",
                )}
              >
                {trial && trial.debits_minor === trial.credits_minor ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <CircleAlert className="h-3 w-3" />
                )}
                {trial ? formatMoney(trial.debits_minor) : "—"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4">
            <h3 className="text-sm font-semibold">Audit log</h3>
            <p className="mt-0.5 text-[10px] text-base-content/40">Newest first</p>
            <div className="mt-3 max-h-[520px] space-y-2 overflow-y-auto">
              {audit?.map((row) => (
                <div key={row.id} className="rounded-lg border border-base-200 p-2.5">
                  <p className="mono text-[9.5px] font-medium">{row.action}</p>
                  <p className="mt-0.5 text-[9px] text-base-content/35">
                    {row.entity_type} · {row.actor_type} · {formatDateTime(row.created_at)}
                  </p>
                </div>
              ))}
              {!audit?.length ? (
                <p className="text-[10px] text-base-content/35">No audit entries yet.</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
