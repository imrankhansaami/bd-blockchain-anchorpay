"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpen, Command, Menu, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";

const titles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Overview", subtitle: "Your payments, settlements and proofs" },
  "/dashboard/payments": { title: "Payments", subtitle: "Every checkout, refund and risk signal" },
  "/dashboard/settlements": { title: "Settlements", subtitle: "Batches, bank payouts and Merkle proofs" },
  "/dashboard/escrow": { title: "Marketplace escrow", subtitle: "Hold, release and dispute buyer funds" },
  "/dashboard/links": { title: "Payment links", subtitle: "Collect without writing code" },
  "/dashboard/cross-border": { title: "Cross-border", subtitle: "Quotes, corridors and partner payouts" },
  "/dashboard/developers": { title: "Developers", subtitle: "API keys, webhooks and sandbox" },
  "/dashboard/settings": { title: "Settings", subtitle: "Merchant profile, fees and security" },
  "/admin": { title: "Operations console", subtitle: "Merchant review, anchors and the ledger" },
};

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const { user, merchant } = useAuth();
  const meta =
    Object.entries(titles).find(([path]) =>
      path === "/dashboard" ? pathname === path : pathname.startsWith(path),
    )?.[1] ?? { title: "Dashboard", subtitle: "BD Blockchain AnchorPay workspace" };

  return (
    <header className="sticky top-0 z-30 border-b border-base-300 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenu}
          className="btn btn-ghost btn-sm btn-circle lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold tracking-tight">{meta.title}</h1>
          <p className="hidden truncate text-[10.5px] text-base-content/40 sm:block">
            {meta.subtitle}
          </p>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/dashboard/payments"
            className="flex h-8 w-56 items-center gap-2 rounded-lg border border-base-300 bg-base-100 px-2.5 text-[11px] text-base-content/35 hover:border-base-300"
          >
            <Search className="h-3.5 w-3.5" />
            Search payments
            <span className="ml-auto inline-flex items-center gap-0.5 rounded border border-base-300 px-1 py-0.5 text-[9px]">
              <Command className="h-2.5 w-2.5" /> K
            </span>
          </Link>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[9.5px] font-medium text-emerald-700 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 pulse-dot" />
          Sandbox
        </div>

        <Link
          href="/dashboard/developers"
          className="btn btn-ghost btn-sm btn-circle text-base-content/45"
          aria-label="Developer docs"
        >
          <BookOpen className="h-4 w-4" />
        </Link>
        <Link
          href="/status"
          className="btn btn-ghost btn-sm btn-circle relative text-base-content/45"
          aria-label="System status"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </Link>

        <div className="ml-1 flex items-center gap-2 border-l border-base-300 pl-3">
          <span className="hidden text-right sm:block">
            <span className="block max-w-[140px] truncate text-[10.5px] font-medium">
              {merchant?.display_name ?? user?.full_name}
            </span>
            <span className="block text-[9px] text-base-content/35">
              {user?.role === "merchant" ? "Merchant" : user?.role}
            </span>
          </span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-700 to-emerald-500 text-[10px] font-semibold text-white">
            {initials(merchant?.display_name ?? user?.full_name)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-base-200 bg-amber-50/60 px-4 py-1.5 text-[9.5px] text-amber-800 sm:px-6 lg:px-8">
        <ShieldCheck className="h-3 w-3" />
        <span className="font-medium">Test mode:</span>
        <span className="text-amber-800/70">
          Card, bKash, Nagad and bank rails are simulated. No real funds move.
        </span>
      </div>
    </header>
  );
}
