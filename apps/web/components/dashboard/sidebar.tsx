"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  Code2,
  Globe2,
  Landmark,
  LayoutDashboard,
  Link2,
  LogOut,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/payments", label: "Payments", icon: ArrowLeftRight },
  { href: "/dashboard/settlements", label: "Settlements", icon: Landmark },
  { href: "/dashboard/escrow", label: "Escrow", icon: ShieldCheck },
  { href: "/dashboard/links", label: "Payment links", icon: Link2 },
  { href: "/dashboard/cross-border", label: "Cross-border", icon: Globe2 },
  { href: "/dashboard/developers", label: "Developers", icon: Code2 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const { user, merchant, logout } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "ops";

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-label="Close menu"
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col overflow-hidden border-r border-white/10 bg-ink text-white transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="absolute inset-0 bg-grid-dark opacity-30" />
        <div className="relative flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Logo textClassName="text-white" href={isAdmin ? "/admin" : "/dashboard"} />
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm btn-circle text-white/60 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex-1 overflow-y-auto px-3 py-4">
          {!isAdmin ? (
            <>
              <p className="px-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/30">
                Workspace
              </p>
              <nav className="mt-2 space-y-0.5">
                {nav.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-medium transition",
                    active
                      ? "text-white"
                      : "text-white/55 hover:bg-white/5 hover:text-white/85",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute inset-0 rounded-lg bg-white/10"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  ) : null}
                  <item.icon
                    className={cn("relative h-4 w-4", active ? "text-emerald-300" : "")}
                  />
                  {item.label}
                  {item.href === "/dashboard/escrow" ? (
                    <span className="ml-auto rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-300">
                      NEW
                    </span>
                  ) : null}
                </Link>
              );
                })}
              </nav>
            </>
          ) : null}

          {isAdmin ? (
            <>
              <p className="mt-6 px-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/30">
                Operations
              </p>
              <Link
                href="/admin"
                onClick={onClose}
                className={cn(
                  "mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] font-medium transition",
                  pathname.startsWith("/admin")
                    ? "bg-white/10 text-white"
                    : "text-white/55 hover:bg-white/5 hover:text-white/85",
                )}
              >
                <ShieldAlert className="h-4 w-4 text-amber-300" />
                Admin console
              </Link>
            </>
          ) : null}

          <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
              <p className="text-[10px] font-medium text-white/70">Sandbox mode</p>
            </div>
            <p className="mt-1 text-[9.5px] leading-4 text-white/35">
              Test rails only. No real money moves.
            </p>
            <Link
              href="/docs"
              className="mt-2 inline-flex text-[9.5px] font-medium text-emerald-300 hover:text-emerald-200"
            >
              View test data →
            </Link>
          </div>
        </div>

        <div className="relative border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-400 text-[10px] font-semibold text-ink">
              {initials(merchant?.display_name ?? user?.full_name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-medium text-white/85">
                {merchant?.display_name ?? user?.full_name}
              </p>
              <p className="truncate text-[9px] text-white/35">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="btn btn-ghost btn-xs btn-circle text-white/40 hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
