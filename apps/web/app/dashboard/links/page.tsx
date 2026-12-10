"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  Loader2,
  Plus,
  QrCode,
  Send,
  Trash2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import type { Paginated, Payment } from "@/lib/types";
import { apiFetch, ApiError, copyText } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { formatMoney, timeAgo } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Modal } from "@/components/modal";

export default function PaymentLinksPage() {
  const { data, error, isLoading, mutate } = useApi<Paginated<Payment>>(
    "/payment-links?page_size=50",
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [shareLink, setShareLink] = useState<Payment | null>(null);
  const [form, setForm] = useState({
    amount: "",
    description: "",
    customer_name: "",
    customer_email: "",
  });

  const links = data?.items ?? [];
  const paid = links.filter((item) => item.status === "captured" || item.status === "refunded");
  const collected = paid.reduce((sum, item) => sum + item.amount_minor - item.refunded_minor, 0);

  async function createLink() {
    const amount = Math.round(Number(form.amount) * 100);
    if (!amount || amount <= 0) {
      toast.error("Enter an amount greater than zero");
      return;
    }
    setCreating(true);
    try {
      const result = await apiFetch<Payment>("/payment-links", {
        method: "POST",
        body: JSON.stringify({
          reference: "ignored",
          amount_minor: amount,
          description: form.description || undefined,
          customer_name: form.customer_name || undefined,
          customer_email: form.customer_email || undefined,
        }),
      });
      toast.success("Payment link created", {
        description: `${formatMoney(result.amount_minor)} · ready to share.`,
      });
      setCreateOpen(false);
      setForm({ amount: "", description: "", customer_name: "", customer_email: "" });
      await mutate();
      setShareLink(result);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create link");
    } finally {
      setCreating(false);
    }
  }

  async function copyLink(link: Payment) {
    if (!link.checkout_url) return;
    const ok = await copyText(link.checkout_url);
    toast[ok ? "success" : "error"](ok ? "Link copied" : "Could not copy link");
  }

  async function cancelLink(link: Payment) {
    if (!window.confirm(`Cancel ${link.reference}? The checkout will stop working.`)) return;
    try {
      await apiFetch(`/payment-links/${link.id}`, { method: "DELETE" });
      toast.success("Link cancelled");
      await mutate();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not cancel link");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Payment links</h2>
          <p className="mt-1 text-xs text-base-content/45">
            Collect from a shareable checkout — no integration required.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="btn btn-primary btn-sm gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" /> Create link
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Links created", value: String(links.length), hint: "All time in sandbox" },
          { label: "Paid links", value: String(paid.length), hint: "Captured or refunded" },
          { label: "Collected", value: formatMoney(collected), hint: "Net of refunds" },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-base-300 bg-white p-4">
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-base-content/40">
              {card.label}
            </p>
            <p className="mt-2 text-lg font-semibold tracking-tight">{card.value}</p>
            <p className="mt-0.5 text-[9.5px] text-base-content/35">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
        <div className="flex items-center justify-between border-b border-base-200 p-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold">Your links</h3>
            <span className="badge badge-ghost badge-xs">{data?.total ?? 0}</span>
          </div>
          <span className="text-[9.5px] text-base-content/35">Hosted checkout · sandbox</span>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-error">Could not load links</p>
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
                  <th className="hidden sm:table-cell">Description</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="hidden md:table-cell">Created</th>
                  <th className="text-right">Actions</th>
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
                  : links.map((link) => (
                      <tr key={link.id} className="border-base-100 text-[11.5px] hover:bg-teal-50/30">
                        <td>
                          <p className="font-medium">{link.reference}</p>
                          <p className="mono text-[9px] text-base-content/35">
                            {link.id.slice(0, 12)}…
                          </p>
                        </td>
                        <td className="hidden max-w-[220px] truncate text-[10.5px] text-base-content/50 sm:table-cell">
                          {link.description ?? "—"}
                        </td>
                        <td className="text-right font-medium">{formatMoney(link.amount_minor)}</td>
                        <td>
                          <StatusBadge status={link.status} />
                        </td>
                        <td className="hidden text-[10px] text-base-content/35 md:table-cell">
                          {timeAgo(link.created_at)}
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            {link.checkout_url ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void copyLink(link)}
                                  className="btn btn-ghost btn-xs"
                                  aria-label="Copy link"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setShareLink(link)}
                                  className="btn btn-ghost btn-xs"
                                  aria-label="Share or show QR"
                                >
                                  <QrCode className="h-3.5 w-3.5" />
                                </button>
                                <a
                                  href={link.checkout_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn btn-ghost btn-xs"
                                  aria-label="Open checkout"
                                >
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </a>
                              </>
                            ) : null}
                            {link.status === "created" || link.status === "pending" ? (
                              <button
                                type="button"
                                onClick={() => void cancelLink(link)}
                                className="btn btn-ghost btn-xs text-error/70 hover:text-error"
                                aria-label="Cancel link"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                {!isLoading && links.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center">
                      <Link2 className="mx-auto h-7 w-7 text-base-content/20" />
                      <p className="mt-2 text-xs font-medium">No payment links yet</p>
                      <p className="mt-1 text-[10.5px] text-base-content/40">
                        Create a link and share it on WhatsApp, email or your storefront.
                      </p>
                      <button
                        onClick={() => setCreateOpen(true)}
                        className="btn btn-primary btn-sm mt-3"
                      >
                        Create your first link
                      </button>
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
        title="Create a payment link"
        description="A hosted checkout you can share anywhere."
        footer={
          <>
            <button onClick={() => setCreateOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void createLink()}
              disabled={creating}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Link2 className="h-3.5 w-3.5" />}
              {creating ? "Creating…" : "Create link"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Amount (BDT)
            </span>
            <input
              type="number"
              min="1"
              step="0.01"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
              placeholder="1,500.00"
              className="input input-bordered w-full bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Description
            </span>
            <input
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Handwoven jamdani saree"
              className="input input-bordered w-full bg-white"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                Customer name (optional)
              </span>
              <input
                value={form.customer_name}
                onChange={(event) => setForm({ ...form, customer_name: event.target.value })}
                placeholder="Ayesha Rahman"
                className="input input-bordered w-full bg-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] font-medium text-base-content/55">
                Customer email (optional)
              </span>
              <input
                type="email"
                value={form.customer_email}
                onChange={(event) => setForm({ ...form, customer_email: event.target.value })}
                placeholder="ayesha@example.com"
                className="input input-bordered w-full bg-white"
              />
            </label>
          </div>
          <div className="rounded-xl bg-base-200/60 p-3 text-[10.5px] leading-5 text-base-content/50">
            The link expires in 30 minutes by default. In production you can set a longer expiry,
            a custom success URL and a partial-payment rule.
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(shareLink)}
        onClose={() => setShareLink(null)}
        title="Share this link"
        description={shareLink ? `${formatMoney(shareLink.amount_minor)} · ${shareLink.reference}` : undefined}
      >
        {shareLink ? (
          <div className="space-y-4">
            <div className="flex justify-center rounded-2xl border border-base-200 bg-white p-5">
              <QRCodeSVG
                value={shareLink.checkout_url ?? ""}
                size={184}
                bgColor="#ffffff"
                fgColor="#0b1220"
                level="M"
              />
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-base-200 bg-base-100 p-2">
              <p className="min-w-0 flex-1 truncate text-[10.5px] text-base-content/55">
                {shareLink.checkout_url}
              </p>
              <button
                type="button"
                onClick={() => void copyLink(shareLink)}
                className="btn btn-ghost btn-xs gap-1"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Pay ${formatMoney(shareLink.amount_minor)} securely: ${shareLink.checkout_url}`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm gap-1.5"
              >
                <Send className="h-3.5 w-3.5" /> Share on WhatsApp
              </a>
              <a
                href={shareLink.checkout_url ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm gap-1.5"
              >
                Open checkout <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="flex items-center gap-1.5 text-[9.5px] text-base-content/35">
              <Check className="h-3 w-3 text-emerald-600" />
              The checkout carries the store brand, not BD Blockchain AnchorPay&apos;s.
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
