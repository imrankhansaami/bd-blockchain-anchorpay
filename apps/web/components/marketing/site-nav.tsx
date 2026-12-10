"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/docs", label: "Developers" },
  { href: "/verify", label: "Verify" },
];

export function SiteNav({ dark = true }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-xl",
        dark ? "border-white/10 bg-ink/85 text-white" : "border-base-300 bg-base-100/90 text-base-content",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo textClassName={dark ? "text-white" : "text-base-content"} />

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition",
                dark
                  ? "text-white/65 hover:bg-white/5 hover:text-white"
                  : "text-base-content/65 hover:bg-base-200 hover:text-base-content",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <Link href="/dashboard" className="btn btn-sm btn-primary gap-1.5">
              Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "btn btn-ghost btn-sm",
                  dark ? "text-white/75 hover:bg-white/10 hover:text-white" : "",
                )}
              >
                Sign in
              </Link>
              <Link href="/register" className="btn btn-sm btn-primary gap-1.5">
                Get started <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className={cn("btn btn-ghost btn-sm btn-circle lg:hidden", dark ? "text-white" : "")}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div
          className={cn(
            "border-t px-5 py-3 lg:hidden",
            dark ? "border-white/10 bg-ink" : "border-base-300 bg-base-100",
          )}
        >
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium",
                  dark ? "text-white/75 hover:bg-white/10 hover:text-white" : "hover:bg-base-200",
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {user ? (
              <Link href="/dashboard" className="btn btn-primary col-span-2">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn btn-outline">
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-primary">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
