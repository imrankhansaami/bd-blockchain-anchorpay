"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Banknote,
  CircleAlert,
  KeyRound,
  Loader2,
  LockKeyhole,
  Save,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import type { Merchant } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApi } from "@/lib/hooks";
import { formatBps, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { CopyButton } from "@/components/copy-button";

type FeeSchedule = {
  currency: string;
  methods: { method: string; bps: number; label: string }[];
  settlement_speed: string;
  reserve_bps: number;
};

export default function SettingsPage() {
  const { merchant, user, refresh } = useAuth();
  const { data: fees, mutate: mutateFees } = useApi<FeeSchedule>("/merchants/me/fee-schedule");
  const [saving, setSaving] = useState(false);
  const [kycLoading, setKycLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [form, setForm] = useState({
    display_name: "",
    website: "",
    payout_bank: "",
    payout_account_name: "",
    payout_account: "",
    settlement_speed: "t1",
  });
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });

  useEffect(() => {
    if (!merchant) return;
    setForm({
      display_name: merchant.display_name,
      website: merchant.website ?? "",
      payout_bank: merchant.payout_bank ?? "",
      payout_account_name: merchant.payout_account_name ?? "",
      payout_account: "",
      settlement_speed: merchant.settlement_speed,
    });
  }, [merchant]);

  async function saveProfile() {
    setSaving(true);
    try {
      await apiFetch<Merchant>("/merchants/me", {
        method: "PATCH",
        body: JSON.stringify({
          display_name: form.display_name,
          website: form.website || undefined,
          payout_bank: form.payout_bank || undefined,
          payout_account_name: form.payout_account_name || undefined,
          payout_account: form.payout_account || undefined,
          settlement_speed: form.settlement_speed,
        }),
      });
      toast.success("Profile updated");
      await refresh();
      await mutateFees();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  }

  async function submitKyc() {
    if (!form.payout_bank || !form.payout_account_name || !form.payout_account) {
      toast.error("Add your payout bank, account name and account number first");
      return;
    }
    setKycLoading(true);
    try {
      await apiFetch("/merchants/me/kyc", {
        method: "POST",
        body: JSON.stringify({
          business_type: merchant?.business_type ?? "marketplace",
          payout_bank: form.payout_bank,
          payout_account_name: form.payout_account_name,
          payout_account: form.payout_account,
          documents: ["trade_license.pdf", "tin_certificate.pdf"],
        }),
      });
      toast.success("KYC submitted", {
        description: "Local development auto-approves; production routes to an ops reviewer.",
      });
      await refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not submit KYC");
    } finally {
      setKycLoading(false);
    }
  }

  async function changePassword() {
    if (passwords.next.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setPasswordLoading(true);
    try {
      await apiFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({
          current_password: passwords.current,
          new_password: passwords.next,
        }),
      });
      toast.success("Password updated");
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update password");
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Settings</h2>
        <p className="mt-1 text-xs text-base-content/45">
          Merchant profile, payout account, fees and account security.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Merchant profile</h3>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Display name
                </span>
                <input
                  value={form.display_name}
                  onChange={(event) => setForm({ ...form, display_name: event.target.value })}
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Legal name
                </span>
                <input
                  value={merchant?.legal_name ?? ""}
                  disabled
                  className="input input-bordered w-full bg-base-100 text-base-content/50"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Website
                </span>
                <input
                  value={form.website}
                  onChange={(event) => setForm({ ...form, website: event.target.value })}
                  placeholder="https://"
                  className="input input-bordered w-full bg-white"
                />
              </label>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Banknote className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Payout account</h3>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">Bank</span>
                <input
                  value={form.payout_bank}
                  onChange={(event) => setForm({ ...form, payout_bank: event.target.value })}
                  placeholder="City Bank PLC"
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Account name
                </span>
                <input
                  value={form.payout_account_name}
                  onChange={(event) =>
                    setForm({ ...form, payout_account_name: event.target.value })
                  }
                  placeholder="Nokshi Mart Limited"
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Account number
                </span>
                <input
                  value={form.payout_account}
                  onChange={(event) => setForm({ ...form, payout_account: event.target.value })}
                  placeholder={merchant?.payout_account_masked ?? "Enter to update"}
                  className="input input-bordered w-full bg-white font-mono text-xs"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Settlement speed
                </span>
                <select
                  value={form.settlement_speed}
                  onChange={(event) => setForm({ ...form, settlement_speed: event.target.value })}
                  className="select select-bordered w-full bg-white"
                >
                  <option value="t0">T+0 — instant, risk-based</option>
                  <option value="t1">T+1 — standard next day</option>
                  <option value="t2">T+2 — high-risk / reserve</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => void saveProfile()}
                disabled={saving}
                className="btn btn-primary btn-sm gap-1.5"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-700" />
                <h3 className="text-sm font-semibold">KYC / KYB</h3>
              </div>
              <StatusBadge status={merchant?.kyc_status ?? "not_started"} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-base-100 p-3">
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  Legal entity
                </p>
                <p className="mt-0.5 text-[11px] font-medium">{merchant?.legal_name}</p>
                <p className="text-[9.5px] text-base-content/35">
                  {merchant?.business_type} · {merchant?.country}
                </p>
              </div>
              <div className="rounded-xl bg-base-100 p-3">
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  KYC hash
                </p>
                <div className="mt-0.5 flex items-center gap-1">
                  <p className="mono min-w-0 flex-1 truncate text-[10px]">
                    {merchant?.kyc_hash ?? "Not submitted"}
                  </p>
                  {merchant?.kyc_hash ? <CopyButton value={merchant.kyc_hash} iconOnly /> : null}
                </div>
              </div>
            </div>
            {merchant?.kyc_note ? (
              <p className="mt-2 rounded-lg bg-amber-50 p-2.5 text-[10px] text-amber-800">
                {merchant.kyc_note}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="max-w-md text-[9.5px] leading-4 text-base-content/40">
                In production, documents route to an ops reviewer and the decision is written to
                the audit log. Local development auto-approves.
              </p>
              <button
                type="button"
                onClick={() => void submitKyc()}
                disabled={kycLoading}
                className="btn btn-outline btn-sm gap-1.5"
              >
                {kycLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
                {merchant?.kyc_status === "approved" ? "Re-submit KYC" : "Submit KYC"}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Change password</h3>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Current
                </span>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(event) => setPasswords({ ...passwords, current: event.target.value })}
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  New
                </span>
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                  className="input input-bordered w-full bg-white"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                  Confirm
                </span>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                  className="input input-bordered w-full bg-white"
                />
              </label>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => void changePassword()}
                disabled={passwordLoading}
                className="btn btn-outline btn-sm gap-1.5"
              >
                {passwordLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LockKeyhole className="h-3.5 w-3.5" />}
                Update password
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Fee schedule</h3>
              <span className="badge badge-ghost badge-xs border-0">{fees?.currency ?? "BDT"}</span>
            </div>
            <div className="mt-3 divide-y divide-base-100">
              {(fees?.methods ?? []).map((fee) => (
                <div key={fee.method} className="flex items-center justify-between py-2">
                  <span className="text-[10.5px] text-base-content/55">{fee.label}</span>
                  <span className="text-[10.5px] font-medium">{formatBps(fee.bps)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-lg bg-base-100 p-3">
              <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                Settlement
              </p>
              <p className="mt-0.5 text-[11px] font-medium uppercase">
                {fees?.settlement_speed ?? merchant?.settlement_speed} ·{" "}
                {fees?.reserve_bps ? `${formatBps(fees.reserve_bps)} reserve` : "no reserve"}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <UserRound className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Account</h3>
            </div>
            <div className="mt-3 space-y-2 text-[10.5px]">
              <div className="flex items-center justify-between">
                <span className="text-base-content/40">Email</span>
                <span className="font-medium">{user?.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base-content/40">Role</span>
                <span className="font-medium capitalize">{user?.role}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base-content/40">Merchant status</span>
                <StatusBadge status={merchant?.status ?? "pending"} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base-content/40">Member since</span>
                <span className="font-medium">{formatDateTime(merchant?.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-semibold">Developer access</h3>
            </div>
            <p className="mt-1 text-[10.5px] leading-5 text-base-content/45">
              Manage API keys, webhooks and test data from the developer workspace.
            </p>
            <Link href="/dashboard/developers" className="btn btn-outline btn-sm mt-3 w-full">
              Open developer tools
            </Link>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-2">
              <CircleAlert className="mt-0.5 h-4 w-4 text-amber-600" />
              <div>
                <p className="text-[11px] font-semibold text-amber-900">Sandbox limitations</p>
                <p className="mt-1 text-[10px] leading-5 text-amber-900/65">
                  No real money moves. Live settlement requires a PSO/PSP partner, bank/MFS
                  agreements and PCI DSS validation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
