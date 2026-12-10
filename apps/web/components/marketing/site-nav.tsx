"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Languages, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth";
import { isStaticDemo, staticDemoRepo } from "@/lib/static-demo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#cross-border", label: "Cross-border" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/docs", label: "Developers" },
  { href: "/verify", label: "Verify" },
];

export function SiteNav({
  dark = true,
  locale = "en",
}: {
  dark?: boolean;
  locale?: "en" | "bn";
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const homeHref = locale === "bn" ? "/bn" : "/";
  const languageHref = locale === "bn" ? "/" : "/bn";
  const languageLabel = locale === "bn" ? "English" : "বাংলা";
  const localHref = (href: string) =>
    locale === "bn" && href.startsWith("/#") ? `/bn${href.slice(1)}` : href;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b backdrop-blur-xl transition-all duration-300",
        dark
          ? cn(
              "text-white",
              scrolled
                ? "border-white/15 bg-ink/95 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.9)]"
                : "border-white/10 bg-ink/80",
            )
          : cn(
              "text-base-content",
              scrolled
                ? "border-base-300 bg-base-100/95 shadow-[0_18px_50px_-30px_rgba(11,18,32,0.35)]"
                : "border-base-300 bg-base-100/80",
            ),
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo href={homeHref} textClassName={dark ? "text-white" : "text-base-content"} />

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={localHref(link.href)}
              className={cn(
                "group relative rounded-lg px-3 py-2 text-sm font-medium transition",
                dark
                  ? "text-white/65 hover:bg-white/5 hover:text-white"
                  : "text-base-content/65 hover:bg-base-200 hover:text-base-content",
              )}
            >
              <span className="relative">
                {link.label}
                <span
                  className={cn(
                    "absolute inset-x-0 -bottom-1 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100",
                    dark ? "bg-emerald-300" : "bg-teal-600",
                  )}
                />
              </span>
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-1 lg:flex">
          <Link
            href={languageHref}
            data-no-translate
            aria-label={locale === "bn" ? "Switch to English" : "বাংলা ভাষায় দেখুন"}
            className={cn(
              "btn btn-ghost btn-sm gap-1.5",
              dark ? "text-white/70 hover:bg-white/10 hover:text-white" : "",
            )}
          >
            <Languages className="h-4 w-4" />
            <span className="text-[11px] font-medium">{languageLabel}</span>
          </Link>
          <ThemeToggle dark={dark} />
          {isStaticDemo ? (
            <a
              href={staticDemoRepo}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm btn-primary gap-1.5"
            >
              GitHub <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : user ? (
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

      <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            "overflow-hidden border-t px-5 lg:hidden",
            dark ? "border-white/10 bg-ink" : "border-base-300 bg-base-100",
          )}
        >
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={localHref(link.href)}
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
          <div className="mb-2 flex items-center justify-between border-t border-white/10 pt-2">
            <Link
              href={languageHref}
              data-no-translate
              onClick={() => setOpen(false)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium",
                dark ? "text-white/75 hover:bg-white/10" : "hover:bg-base-200",
              )}
            >
              <Languages className="h-4 w-4" />
              {languageLabel}
            </Link>
            <ThemeToggle dark={dark} />
          </div>
          <div className="mt-1 grid grid-cols-2 gap-2 pb-3">
            {isStaticDemo ? (
              <a
                href={staticDemoRepo}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary col-span-2 gap-1.5"
              >
                View the repository <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : user ? (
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
        </motion.div>
      ) : null}
      </AnimatePresence>
    </header>
  );
}
