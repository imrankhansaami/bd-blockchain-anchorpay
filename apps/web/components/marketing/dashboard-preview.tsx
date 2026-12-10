"use client";

import { useEffect, useRef } from "react";
import { animate, createDrawable } from "animejs";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Landmark,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { StatusBadge } from "@/components/status-badge";

const rows = [
  {
    method: "bKash",
    ref: "ORD-2026-1042",
    amount: "৳1,250.00",
    status: "captured",
    icon: Wallet,
    color: "bg-pink-50 text-pink-600",
  },
  {
    method: "Visa •••• 4242",
    ref: "ORD-2026-1041",
    amount: "৳4,800.00",
    status: "captured",
    icon: ArrowDownLeft,
    color: "bg-sky-50 text-sky-600",
  },
  {
    method: "Nagad",
    ref: "ORD-2026-1040",
    amount: "৳650.00",
    status: "pending",
    icon: Wallet,
    color: "bg-orange-50 text-orange-600",
  },
];

export function DashboardPreview() {
  const chartPathRef = useRef<SVGPathElement>(null);
  const reduce = useSafeReducedMotion();

  useEffect(() => {
    if (!chartPathRef.current || reduce) return;
    const [drawable] = createDrawable(chartPathRef.current, 0, 0);
    const animation = animate(drawable, {
      draw: ["0 0", "1 1"],
      duration: 1800,
      delay: 420,
      ease: "inOutSine",
    });
    return () => {
      animation.pause();
    };
  }, [reduce]);

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="absolute -inset-6 rounded-[36px] bg-emerald-400/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-[26px] border border-white/15 bg-white shadow-[0_40px_120px_-40px_rgba(0,0,0,0.7)]">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-500">
            app.bdblockchainanchorpay.dev
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 pulse-dot" />
            Sandbox
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
                Overview
              </p>
              <p className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
                Good morning, Nusrat
              </p>
            </div>
            <button className="rounded-lg bg-teal-700 px-3 py-1.5 text-[11px] font-medium text-white">
              Create link
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {[
              { label: "Volume · 30d", value: "৳4.28M", delta: "+18.4%" },
              { label: "Net revenue", value: "৳92.4k", delta: "+12.1%" },
              { label: "Success rate", value: "97.8%", delta: "+0.6%" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <p className="text-[9px] font-medium uppercase tracking-wide text-slate-400">
                  {stat.label}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{stat.value}</p>
                <p className="mt-0.5 text-[9px] font-medium text-emerald-600">{stat.delta}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-slate-700">Payment volume</p>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] text-slate-500">
                Last 14 days
              </span>
            </div>
            <svg viewBox="0 0 460 110" className="mt-3 h-[92px] w-full" aria-hidden="true">
              <defs>
                <linearGradient id="previewFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[20, 45, 70, 95].map((y) => (
                <line
                  key={y}
                  x1="0"
                  x2="460"
                  y1={y}
                  y2={y}
                  stroke="#eef2f1"
                  strokeWidth="1"
                />
              ))}
              <path
                d="M0 92 C25 88 38 72 60 74 C82 76 94 58 118 60 C142 62 150 42 174 46 C198 50 210 66 234 58 C258 50 266 34 290 38 C314 42 326 28 350 32 C374 36 384 20 408 24 C432 28 444 14 460 10 L460 110 L0 110 Z"
                fill="url(#previewFill)"
              />
              <path
                ref={chartPathRef}
                d="M0 92 C25 88 38 72 60 74 C82 76 94 58 118 60 C142 62 150 42 174 46 C198 50 210 66 234 58 C258 50 266 34 290 38 C314 42 326 28 350 32 C374 36 384 20 408 24 C432 28 444 14 460 10"
                fill="none"
                stroke="#0f766e"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="460" cy="10" r="3.5" fill="#0f766e" stroke="white" strokeWidth="2" />
            </svg>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-slate-700">Recent payments</p>
              <span className="text-[10px] font-medium text-teal-700">View all</span>
            </div>
            <div className="mt-2 divide-y divide-slate-100">
              {rows.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.ref} className="flex items-center gap-2.5 py-2.5">
                    <span className={`grid h-7 w-7 place-items-center rounded-lg ${row.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[10.5px] font-medium text-slate-800">
                        {row.method}
                      </p>
                      <p className="text-[9px] text-slate-400">{row.ref}</p>
                    </div>
                    <p className="text-[10.5px] font-semibold text-slate-800">{row.amount}</p>
                    <StatusBadge status={row.status} className="scale-90" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="animate-float-slow absolute -right-4 -top-5 hidden w-[210px] rounded-2xl border border-white/20 bg-white p-3.5 shadow-2xl sm:block">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] font-semibold text-slate-900">Settlement anchored</p>
            <p className="mono text-[8px] text-slate-400">0x8f3a…c21d</p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
          <span className="text-[9px] text-slate-500">Batch 2026-12-09</span>
          <span className="flex items-center gap-1 text-[9px] font-medium text-emerald-600">
            <Check className="h-3 w-3" /> Verified
          </span>
        </div>
      </div>

      <div className="animate-float-slow absolute -bottom-6 -left-5 hidden w-[190px] rounded-2xl border border-white/20 bg-white p-3.5 shadow-2xl [animation-delay:1.2s] sm:block">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-50 text-amber-600">
            <Landmark className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[10px] font-semibold text-slate-900">Escrow locked</p>
            <p className="text-[14px] font-semibold text-slate-900">৳42,500.00</p>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1 text-[9px] text-slate-500">
          <ArrowUpRight className="h-3 w-3 text-emerald-500" /> 8 orders protected
        </div>
      </div>
    </div>
  );
}
