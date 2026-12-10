"use client";

import { CheckCircle2, CircleAlert, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import type { PublicStatus } from "@/lib/types";
import { useApi } from "@/lib/hooks";
import { formatDateTime } from "@/lib/format";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { StatusBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

export default function StatusPage() {
  const { data, error, isLoading, mutate } = useApi<PublicStatus>("/public/status");

  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav />
      <main>
        <section className="relative overflow-hidden bg-ink text-white">
          <div className="absolute inset-0 bg-grid-dark opacity-50" />
          <div className="relative mx-auto max-w-5xl px-5 py-14 sm:px-8 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                  System status
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  {isLoading
                    ? "Checking systems…"
                    : data?.status === "operational"
                      ? "All systems operational."
                      : data?.status === "degraded"
                        ? "Some systems are degraded."
                        : "We are investigating an outage."}
                </h1>
                <p className="mt-3 flex items-center gap-2 text-xs text-white/45">
                  {data?.status === "operational" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <CircleAlert className="h-4 w-4 text-amber-300" />
                  )}
                  Last checked {formatDateTime(data?.updated_at ?? new Date().toISOString())}
                </p>
              </div>
              <button
                onClick={() => void mutate()}
                className="btn btn-outline btn-sm gap-1.5 border-white/15 text-white hover:bg-base-100/10"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 lg:py-14">
          {error ? (
            <div className="rounded-2xl border border-error/20 bg-base-100 p-6 text-center">
              <CircleAlert className="mx-auto h-6 w-6 text-error/60" />
              <p className="mt-2 text-sm font-medium">Could not load status</p>
              <p className="mt-1 text-xs text-base-content/45">{error.message}</p>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
                <div className="flex items-center justify-between border-b border-base-200 p-4">
                  <h2 className="text-sm font-semibold">Components</h2>
                  <span className="text-[9.5px] uppercase tracking-wider text-base-content/35">
                    Live
                  </span>
                </div>
                <div className="divide-y divide-base-100">
                  {(data?.components ?? []).map((component) => (
                    <div key={component.name} className="flex items-start gap-3 p-4">
                      <span
                        className={cn(
                          "mt-0.5 grid h-7 w-7 place-items-center rounded-lg",
                          component.status === "operational"
                            ? "bg-emerald-50 text-emerald-600"
                            : component.status === "degraded"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-error/10 text-error",
                        )}
                      >
                        {component.status === "operational" ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <CircleAlert className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[11.5px] font-medium">{component.name}</p>
                          <StatusBadge status={component.status} />
                        </div>
                        <p className="mt-1 text-[10.5px] leading-5 text-base-content/45">
                          {component.description}
                        </p>
                      </div>
                    </div>
                  ))}
                  {isLoading ? (
                    <div className="p-4">
                      <div className="skeleton h-20 w-full" />
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
                  <h2 className="text-sm font-semibold">Incident history</h2>
                  <div className="mt-3 space-y-3">
                    {(data?.incidents ?? []).map((incident) => (
                      <div key={incident.id} className="rounded-xl border border-base-200 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[10.5px] font-medium">{incident.title}</p>
                          <StatusBadge status={incident.status} dot={false} />
                        </div>
                        <p className="mt-1 text-[9.5px] text-base-content/35">
                          {formatDateTime(incident.started_at)}
                          {incident.resolved_at ? ` → ${formatDateTime(incident.resolved_at)}` : ""}
                        </p>
                        <p className="mt-1 text-[10px] leading-5 text-base-content/45">
                          {incident.summary}
                        </p>
                      </div>
                    ))}
                    {!data?.incidents.length && !isLoading ? (
                      <p className="text-[10.5px] text-base-content/40">No incidents reported.</p>
                    ) : null}
                  </div>
                </div>

                <div className="rounded-2xl border border-base-300 bg-base-100 p-4">
                  <h2 className="text-sm font-semibold">Reliability targets</h2>
                  <div className="mt-3 space-y-2">
                    {[
                      ["API uptime", "99.95%"],
                      ["Checkout uptime", "99.95%"],
                      ["Settlement anchor", "99.9%"],
                      ["Support first response", "< 15 min"],
                    ].map(([label, value]) => (
                      <div key={label} className="flex items-center justify-between text-[10.5px]">
                        <span className="text-base-content/45">{label}</span>
                        <span className="font-medium">{value}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-[9.5px] text-base-content/35">
                    <Clock className="h-3 w-3" /> Targets, not a live SLA in sandbox.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[10.5px] leading-5 text-amber-900/70">
            <strong className="font-semibold">BD Blockchain AnchorPay sandbox notice:</strong> card, bKash, Nagad and bank
            rails are simulated. The permissioned chain may be in simulated mode; proofs are still
            computed locally and can be verified in the browser.
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
