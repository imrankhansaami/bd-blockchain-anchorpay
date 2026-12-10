"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  ExternalLink,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Webhook,
} from "lucide-react";
import { toast } from "sonner";
import type { ApiKey, WebhookDelivery, WebhookEndpoint } from "@/lib/types";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import { timeAgo } from "@/lib/format";
import { CopyButton } from "@/components/copy-button";
import { Modal } from "@/components/modal";
import { CodeTabs } from "@/components/marketing/code-tabs";
import { StatusBadge } from "@/components/status-badge";

const allScopes = [
  ["payments:read", "Read payments, customers and events"],
  ["payments:write", "Create payments and refunds"],
  ["settlements:read", "Read settlements, proofs and balance"],
  ["settlements:write", "Create settlement batches"],
] as const;

const allEvents = [
  "payment.captured",
  "payment.refunded",
  "payment.failed",
  "settlement.anchored",
  "settlement.paid",
  "escrow.released",
];

export default function DevelopersPage() {
  const { data: keys, error: keysError, isLoading: keysLoading, mutate: mutateKeys } =
    useApi<ApiKey[]>("/merchants/me/api-keys");
  const { data: endpoints, error: endpointsError, isLoading: endpointsLoading, mutate: mutateEndpoints } =
    useApi<WebhookEndpoint[]>("/webhooks");

  const [keyOpen, setKeyOpen] = useState(false);
  const [keyName, setKeyName] = useState("Server integration");
  const [keyScopes, setKeyScopes] = useState<string[]>([
    "payments:read",
    "payments:write",
    "settlements:read",
  ]);
  const [keyEnv, setKeyEnv] = useState("test");
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const [hookOpen, setHookOpen] = useState(false);
  const [hookUrl, setHookUrl] = useState(
    "https://example.com/webhooks/bdblockchainanchorpay",
  );
  const [hookEvents, setHookEvents] = useState<string[]>(["payment.captured", "settlement.anchored"]);
  const [creatingHook, setCreatingHook] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [deliveriesFor, setDeliveriesFor] = useState<WebhookEndpoint | null>(null);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[] | null>(null);
  const [testing, setTesting] = useState<string | null>(null);

  const baseUrl =
    typeof window !== "undefined" ? `${window.location.origin}/api/v1` : "https://api.bdblockchainanchorpay.dev/v1";

  async function createKey() {
    if (!keyName.trim() || keyScopes.length === 0) {
      toast.error("Name the key and select at least one scope");
      return;
    }
    setCreatingKey(true);
    try {
      const created = await apiFetch<ApiKey>("/merchants/me/api-keys", {
        method: "POST",
        body: JSON.stringify({ name: keyName, scopes: keyScopes, environment: keyEnv }),
      });
      setRevealedKey(created.key ?? "");
      setKeyOpen(false);
      await mutateKeys();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create key");
    } finally {
      setCreatingKey(false);
    }
  }

  async function revokeKey(key: ApiKey) {
    if (!window.confirm(`Revoke ${key.name}? Requests using it will start failing.`)) return;
    try {
      await apiFetch(`/merchants/me/api-keys/${key.id}`, { method: "DELETE" });
      toast.success("API key revoked");
      await mutateKeys();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not revoke key");
    }
  }

  async function createWebhook() {
    if (!hookUrl.startsWith("http")) {
      toast.error("Enter an HTTPS endpoint URL");
      return;
    }
    setCreatingHook(true);
    try {
      const created = await apiFetch<WebhookEndpoint>("/webhooks", {
        method: "POST",
        body: JSON.stringify({ url: hookUrl, events: hookEvents }),
      });
      setRevealedSecret(created.secret ?? "");
      setHookOpen(false);
      await mutateEndpoints();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not create webhook");
    } finally {
      setCreatingHook(false);
    }
  }

  async function testWebhook(endpoint: WebhookEndpoint) {
    setTesting(endpoint.id);
    try {
      const delivery = await apiFetch<WebhookDelivery>(`/webhooks/${endpoint.id}/test`, {
        method: "POST",
      });
      toast[delivery.status === "delivered" ? "success" : "warning"](
        `Test delivery ${delivery.status}`,
        {
          description:
            delivery.status === "delivered"
              ? `HTTP ${delivery.response_code}`
              : delivery.response_body ?? "Endpoint did not return 2xx",
        },
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Test delivery failed");
    } finally {
      setTesting(null);
    }
  }

  async function openDeliveries(endpoint: WebhookEndpoint) {
    setDeliveriesFor(endpoint);
    setDeliveries(null);
    try {
      const rows = await apiFetch<WebhookDelivery[]>(`/webhooks/${endpoint.id}/deliveries`);
      setDeliveries(rows);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not load deliveries");
    }
  }

  async function replay(delivery: WebhookDelivery) {
    try {
      await apiFetch(`/webhooks/deliveries/${delivery.id}/replay`, { method: "POST" });
      toast.success("Delivery replayed");
      if (deliveriesFor) {
        const rows = await apiFetch<WebhookDelivery[]>(`/webhooks/${deliveriesFor.id}/deliveries`);
        setDeliveries(rows);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Replay failed");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Developers</h2>
        <p className="mt-1 text-xs text-base-content/45">
          API keys, signed webhooks and a sandbox that behaves like production.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
            <div className="flex items-center justify-between border-b border-base-200 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-teal-700" />
                  <h3 className="text-sm font-semibold">API keys</h3>
                </div>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  Server-side keys with scoped permissions
                </p>
              </div>
              <button onClick={() => setKeyOpen(true)} className="btn btn-primary btn-xs gap-1">
                <Plus className="h-3 w-3" /> Create key
              </button>
            </div>
            <div className="divide-y divide-base-100">
              {keysLoading ? (
                <div className="p-4">
                  <div className="skeleton h-10 w-full" />
                </div>
              ) : keysError ? (
                <p className="p-4 text-xs text-error">{keysError.message}</p>
              ) : keys?.length ? (
                keys.map((key) => (
                  <div key={key.id} className="flex flex-wrap items-center gap-3 p-4">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-base-100 text-base-content/40">
                      <KeyRound className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[11.5px] font-medium">{key.name}</p>
                        <span className="badge badge-ghost badge-xs border-0">
                          {key.environment}
                        </span>
                        {key.revoked_at ? (
                          <span className="badge badge-error badge-xs border-0">revoked</span>
                        ) : null}
                      </div>
                      <p className="mono mt-0.5 text-[9.5px] text-base-content/35">
                        {key.prefix}… · {key.scopes.join(", ")}
                      </p>
                    </div>
                    <div className="text-right text-[9.5px] text-base-content/35">
                      <p>{key.last_used_at ? timeAgo(key.last_used_at) : "Never used"}</p>
                      <p>created {timeAgo(key.created_at)}</p>
                    </div>
                    {!key.revoked_at ? (
                      <button
                        onClick={() => void revokeKey(key)}
                        className="btn btn-ghost btn-xs text-error/60 hover:text-error"
                        aria-label="Revoke key"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-[11px] text-base-content/40">
                  No keys yet. Create one for your server.
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-base-300 bg-white">
            <div className="flex items-center justify-between border-b border-base-200 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <Webhook className="h-4 w-4 text-teal-700" />
                  <h3 className="text-sm font-semibold">Webhooks</h3>
                </div>
                <p className="mt-0.5 text-[10.5px] text-base-content/40">
                  HMAC-signed events with retries and replay
                </p>
              </div>
              <button onClick={() => setHookOpen(true)} className="btn btn-primary btn-xs gap-1">
                <Plus className="h-3 w-3" /> Add endpoint
              </button>
            </div>
            <div className="divide-y divide-base-100">
              {endpointsLoading ? (
                <div className="p-4">
                  <div className="skeleton h-10 w-full" />
                </div>
              ) : endpointsError ? (
                <p className="p-4 text-xs text-error">{endpointsError.message}</p>
              ) : endpoints?.length ? (
                endpoints.map((endpoint) => (
                  <div key={endpoint.id} className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="mono min-w-0 flex-1 truncate text-[10.5px] font-medium">
                        {endpoint.url}
                      </p>
                      <StatusBadge status={endpoint.status === "active" ? "operational" : "failed"} />
                    </div>
                    <p className="mt-1 text-[9.5px] text-base-content/35">
                      {endpoint.events.join(" · ")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <button
                        onClick={() => void testWebhook(endpoint)}
                        disabled={testing === endpoint.id}
                        className="btn btn-ghost btn-xs gap-1 text-teal-700"
                      >
                        {testing === endpoint.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Send className="h-3 w-3" />
                        )}
                        Send test
                      </button>
                      <button
                        onClick={() => void openDeliveries(endpoint)}
                        className="btn btn-ghost btn-xs gap-1"
                      >
                        <RefreshCw className="h-3 w-3" /> Deliveries
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-[11px] text-base-content/40">
                  No webhook endpoints. Add one to receive payment events.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-teal-700" />
                <h3 className="text-sm font-semibold">Quickstart</h3>
              </div>
              <a
                href="/docs"
                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-teal-700"
              >
                Full docs <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-3">
              <CodeTabs />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold">Connection details</h3>
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">Base URL</p>
                <div className="mt-1 flex items-center gap-1 rounded-lg bg-base-100 px-2.5 py-2">
                  <p className="mono min-w-0 flex-1 truncate text-[10px]">{baseUrl}</p>
                  <CopyButton value={baseUrl} iconOnly />
                </div>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">Auth</p>
                <div className="mt-1 rounded-lg bg-base-100 px-2.5 py-2">
                  <p className="mono text-[10px]">X-API-Key: sk_test_...</p>
                  <p className="mono mt-0.5 text-[10px] text-base-content/40">
                    Authorization: Bearer sk_test_...
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[9px] uppercase tracking-wider text-base-content/35">
                  Idempotency
                </p>
                <div className="mt-1 rounded-lg bg-base-100 px-2.5 py-2">
                  <p className="mono text-[10px]">Idempotency-Key: order_1042_v1</p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-[10px] leading-5 text-base-content/40">
              Keys are shown once. Store them in a secret manager, not in client-side code.
            </p>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold">Sandbox test data</h3>
            <div className="mt-3 space-y-2">
              {[
                ["Card success", "4242 4242 4242 4242"],
                ["Card decline", "4000 0000 0000 0002"],
                ["Insufficient funds", "4000 0000 0000 9995"],
                ["bKash success", "01700000000"],
                ["Wallet pending", "01800000000"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-2 rounded-lg border border-base-200 px-2.5 py-2">
                  <span className="text-[10.5px] text-base-content/55">{label}</span>
                  <div className="flex items-center gap-1">
                    <span className="mono text-[9.5px]">{value}</span>
                    <CopyButton value={value} iconOnly />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-base-300 bg-ink p-4 text-white sm:p-5">
            <div className="flex items-center gap-2">
              <ShieldCheckIcon />
              <h3 className="text-sm font-semibold">Webhook signature</h3>
            </div>
            <p className="mt-2 text-[10.5px] leading-5 text-white/45">
              Verify every request before fulfilling an order:
            </p>
            <pre className="mono mt-2 overflow-x-auto rounded-lg bg-black/25 p-2.5 text-[9.5px] leading-5 text-emerald-200/75">
{`X-AnchorPay-Signature:
sha256=HMAC_SHA256(secret, raw_body)`}
            </pre>
            <a
              href="/docs#webhooks"
              className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300"
            >
              Signature examples <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          <div className="rounded-2xl border border-base-300 bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold">Need a hand?</h3>
            <p className="mt-1 text-[10.5px] leading-5 text-base-content/45">
              The sandbox is self-serve. For partner certification, webhook debugging or a
              dedicated test account, talk to the team.
            </p>
            <a
              href="mailto:developers@anchorpay.dev"
              className="btn btn-outline btn-sm mt-3 w-full gap-1.5"
            >
              Contact developer support <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Create key modal */}
      <Modal
        open={keyOpen}
        onClose={() => setKeyOpen(false)}
        title="Create an API key"
        description="Scopes are enforced server-side. Start with the minimum."
        footer={
          <>
            <button onClick={() => setKeyOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void createKey()}
              disabled={creatingKey}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creatingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
              {creatingKey ? "Creating…" : "Create key"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">Name</span>
            <input
              value={keyName}
              onChange={(event) => setKeyName(event.target.value)}
              className="input input-bordered w-full bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Environment
            </span>
            <select
              value={keyEnv}
              onChange={(event) => setKeyEnv(event.target.value)}
              className="select select-bordered w-full bg-white"
            >
              <option value="test">Test</option>
              <option value="live">Live (partner approval required)</option>
            </select>
          </label>
          <div>
            <p className="mb-1 text-[10px] font-medium text-base-content/55">Scopes</p>
            <div className="space-y-1.5">
              {allScopes.map(([scope, description]) => (
                <label
                  key={scope}
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-base-200 p-2.5"
                >
                  <input
                    type="checkbox"
                    checked={keyScopes.includes(scope)}
                    onChange={(event) =>
                      setKeyScopes((current) =>
                        event.target.checked
                          ? [...current, scope]
                          : current.filter((item) => item !== scope),
                      )
                    }
                    className="checkbox checkbox-xs checkbox-primary mt-0.5"
                  />
                  <span>
                    <span className="mono block text-[10px] font-medium">{scope}</span>
                    <span className="block text-[9.5px] text-base-content/40">{description}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Reveal key modal */}
      <Modal
        open={Boolean(revealedKey)}
        onClose={() => setRevealedKey(null)}
        title="Copy your API key"
        description="This is the only time the full key will be shown."
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] leading-5 text-amber-900/75">
          Store this in a secret manager. Do not commit it or ship it in a browser bundle.
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-ink p-3">
          <p className="mono min-w-0 flex-1 break-all text-[10px] text-emerald-200/80">
            {revealedKey}
          </p>
          <CopyButton value={revealedKey ?? ""} iconOnly className="text-white/60 hover:text-white" />
        </div>
        <button onClick={() => setRevealedKey(null)} className="btn btn-primary btn-sm mt-4 w-full">
          I stored it
        </button>
      </Modal>

      {/* Create webhook modal */}
      <Modal
        open={hookOpen}
        onClose={() => setHookOpen(false)}
        title="Add a webhook endpoint"
        description="We sign the raw body with your endpoint secret."
        footer={
          <>
            <button onClick={() => setHookOpen(false)} className="btn btn-ghost btn-sm">
              Cancel
            </button>
            <button
              onClick={() => void createWebhook()}
              disabled={creatingHook}
              className="btn btn-primary btn-sm gap-1.5"
            >
              {creatingHook ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Webhook className="h-3.5 w-3.5" />}
              {creatingHook ? "Adding…" : "Add endpoint"}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-[10px] font-medium text-base-content/55">
              Endpoint URL
            </span>
            <input
              value={hookUrl}
              onChange={(event) => setHookUrl(event.target.value)}
              placeholder="https://your-app.com/webhooks/bdblockchainanchorpay"
              className="input input-bordered w-full bg-white font-mono text-xs"
            />
          </label>
          <div>
            <p className="mb-1 text-[10px] font-medium text-base-content/55">Events</p>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {allEvents.map((event) => (
                <label
                  key={event}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-base-200 px-2.5 py-2"
                >
                  <input
                    type="checkbox"
                    checked={hookEvents.includes(event)}
                    onChange={(event_) =>
                      setHookEvents((current) =>
                        event_.target.checked
                          ? [...current, event]
                          : current.filter((item) => item !== event),
                      )
                    }
                    className="checkbox checkbox-xs checkbox-primary"
                  />
                  <span className="mono text-[9.5px]">{event}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Reveal secret modal */}
      <Modal
        open={Boolean(revealedSecret)}
        onClose={() => setRevealedSecret(null)}
        title="Webhook signing secret"
        description="Use this to verify the X-AnchorPay-Signature header."
      >
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[10.5px] leading-5 text-amber-900/75">
          Shown once. Rotate by creating a new endpoint and disabling the old one.
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-ink p-3">
          <p className="mono min-w-0 flex-1 break-all text-[10px] text-emerald-200/80">
            {revealedSecret}
          </p>
          <CopyButton value={revealedSecret ?? ""} iconOnly className="text-white/60 hover:text-white" />
        </div>
        <button onClick={() => setRevealedSecret(null)} className="btn btn-primary btn-sm mt-4 w-full">
          Done
        </button>
      </Modal>

      {/* Deliveries modal */}
      <Modal
        open={Boolean(deliveriesFor)}
        onClose={() => {
          setDeliveriesFor(null);
          setDeliveries(null);
        }}
        title="Webhook deliveries"
        description={deliveriesFor?.url}
        wide
      >
        {deliveries === null ? (
          <div className="flex items-center gap-2 py-8 text-sm text-base-content/40">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading deliveries…
          </div>
        ) : deliveries.length === 0 ? (
          <p className="py-8 text-center text-xs text-base-content/40">
            No deliveries yet. Send a test from the endpoint row.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-base-200">
            <table className="table table-xs">
              <thead>
                <tr className="text-[9px] uppercase tracking-wider text-base-content/35">
                  <th>Event</th>
                  <th>Status</th>
                  <th>Code</th>
                  <th>Attempts</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => (
                  <tr key={delivery.id} className="text-[10.5px]">
                    <td className="mono">{delivery.event}</td>
                    <td>
                      <StatusBadge status={delivery.status} />
                    </td>
                    <td>{delivery.response_code ?? "—"}</td>
                    <td>{delivery.attempts}</td>
                    <td className="text-[9.5px] text-base-content/35">
                      {timeAgo(delivery.created_at)}
                    </td>
                    <td className="text-right">
                      <button
                        onClick={() => void replay(delivery)}
                        className="btn btn-ghost btn-xs gap-1"
                      >
                        <RefreshCw className="h-3 w-3" /> Replay
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ShieldCheckIcon() {
  return (
    <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
      <Check className="h-3.5 w-3.5" />
    </span>
  );
}
