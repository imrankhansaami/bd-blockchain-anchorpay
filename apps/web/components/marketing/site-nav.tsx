"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgePercent,
  BookOpen,
  Braces,
  Building2,
  ChevronDown,
  Code2,
  CreditCard,
  FileText,
  Globe2,
  GraduationCap,
  HeartPulse,
  Languages,
  Link2,
  LockKeyhole,
  Menu,
  Plug,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth";
import { isStaticDemo, staticDemoRepo } from "@/lib/static-demo";
import { cn } from "@/lib/utils";

type MenuItem = {
  label: string;
  description: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
};

type Menu = {
  label: string;
  items: MenuItem[];
};

const menus: Menu[] = [
  {
    label: "Product",
    items: [
      {
        label: "Payment gateway",
        description: "Hosted checkout for cards, MFS and bank",
        href: "/#features",
        icon: CreditCard,
      },
      {
        label: "Payment methods & EMI",
        description: "33+ channels, EMI calculator and Bangla QR",
        href: "/#payment-methods",
        icon: BadgePercent,
      },
      {
        label: "Invoices",
        description: "Send, track and get paid from one dashboard",
        href: "/invoice/demo",
        icon: FileText,
      },
      {
        label: "Payment links",
        description: "Share a link and collect payments without code",
        href: "/docs#payment-links",
        icon: Link2,
      },
      {
        label: "Marketplace escrow",
        description: "Fund, release, refund and resolve disputes",
        href: "/#how-it-works",
        icon: LockKeyhole,
      },
      {
        label: "Cross-border",
        description: "FX quotes and payouts to USD, AED, SGD and EUR",
        href: "/#cross-border",
        icon: Globe2,
      },
    ],
  },
  {
    label: "Solutions",
    items: [
      {
        label: "Marketplaces",
        description: "Split payments, escrow and seller payouts",
        href: "/#solutions",
        icon: Store,
      },
      {
        label: "SaaS & subscriptions",
        description: "Recurring billing with tokenized cards",
        href: "/docs#subscriptions",
        icon: Repeat,
      },
      {
        label: "Education",
        description: "Fees, invoices and payment links",
        href: "/#solutions",
        icon: GraduationCap,
      },
      {
        label: "Healthcare",
        description: "Hospital billing and payment collection",
        href: "/#solutions",
        icon: HeartPulse,
      },
      {
        label: "Retail & F-commerce",
        description: "Bangla QR and in-store payments",
        href: "/#payment-methods",
        icon: ShoppingBag,
      },
      {
        label: "NGO & RMG",
        description: "Collections, disbursements and reconciliation",
        href: "/#solutions",
        icon: Building2,
      },
    ],
  },
  {
    label: "Developers",
    items: [
      {
        label: "Documentation",
        description: "API reference and integration guides",
        href: "/docs",
        icon: BookOpen,
      },
      {
        label: "API reference",
        description: "Payments, settlements, proofs and webhooks",
        href: "/docs#overview",
        icon: Braces,
      },
      {
        label: "SDKs",
        description: "TypeScript, Python and mobile",
        href: "/docs#sdks",
        icon: Code2,
      },
      {
        label: "Plugins",
        description: "WooCommerce, Shopify, Odoo and more",
        href: "/docs#plugins",
        icon: Plug,
      },
      {
        label: "System status",
        description: "Live platform health and incidents",
        href: "/status",
        icon: Activity,
      },
      {
        label: "Verify a proof",
        description: "Public Merkle verifier, no login",
        href: "/verify",
        icon: ShieldCheck,
      },
    ],
  },
];

export function SiteNav({ locale = "en" }: { locale?: "en" | "bn" }) {
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const { user } = useAuth();

  const homeHref = locale === "bn" ? "/bn" : "/";
  const languageHref = locale === "bn" ? "/" : "/bn";
  const languageLabel = locale === "bn" ? "English" : "বাংলা";
  const localHref = (href: string) =>
    locale === "bn" && href.startsWith("/#") ? `/bn${href.slice(1)}` : href;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  function hoverOpen(label: string) {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpenMenu(label);
  }

  function hoverClose() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 140);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-base-300 bg-base-100/95 text-base-content backdrop-blur-xl transition-all duration-300",
        scrolled && "shadow-[0_12px_40px_-30px_rgba(11,18,32,0.5)]",
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center px-5 sm:px-8">
        <Logo href={homeHref} textClassName="text-base-content" />

        <div
          ref={navRef}
          className="ml-8 hidden flex-1 items-center gap-0.5 lg:flex"
          onMouseLeave={hoverClose}
        >
          {menus.map((menu) => (
            <div
              key={menu.label}
              className="relative"
              onMouseEnter={() => hoverOpen(menu.label)}
            >
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === menu.label ? null : menu.label)}
                aria-expanded={openMenu === menu.label}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                  openMenu === menu.label
                    ? "bg-base-200 text-base-content"
                    : "text-base-content/65 hover:bg-base-200 hover:text-base-content",
                )}
              >
                {menu.label}
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-base-content/40 transition-transform duration-200",
                    openMenu === menu.label && "rotate-180",
                  )}
                />
              </button>

              <AnimatePresence>
                {openMenu === menu.label ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.985 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 top-full z-50 mt-2 w-[380px] overflow-hidden rounded-2xl border border-base-300 bg-base-100 p-2 shadow-[0_24px_70px_-30px_rgba(11,18,32,0.45)]"
                  >
                    <div className="grid gap-0.5">
                      {menu.items.map((item) => (
                        <Link
                          key={item.label}
                          href={localHref(item.href)}
                          onClick={() => setOpenMenu(null)}
                          className="group flex items-start gap-3 rounded-xl p-3 transition hover:bg-base-200"
                        >
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-teal-700/10 text-teal-700 dark:text-teal-300">
                            <item.icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1 text-[12px] font-semibold">
                              {item.label}
                              <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-50" />
                            </span>
                            <span className="mt-0.5 block text-[10.5px] leading-4 text-base-content/45">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ))}

          <Link
            href={localHref("/#pricing")}
            className="rounded-lg px-3 py-2 text-[13px] font-medium text-base-content/65 transition hover:bg-base-200 hover:text-base-content"
          >
            Pricing
          </Link>
        </div>

        <div className="ml-auto hidden items-center gap-1 lg:flex">
          <Link
            href={languageHref}
            data-no-translate
            aria-label={locale === "bn" ? "Switch to English" : "বাংলা ভাষায় দেখুন"}
            className="btn btn-ghost btn-sm gap-1.5 text-base-content/65 hover:bg-base-200 hover:text-base-content"
          >
            <Languages className="h-4 w-4" />
            <span className="text-[11px] font-medium">{languageLabel}</span>
          </Link>
          <ThemeToggle />
          <span className="mx-1 h-5 w-px bg-base-300" />
          {isStaticDemo ? (
            <>
              <a
                href={staticDemoRepo}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm gap-1.5 border-base-300"
              >
                GitHub <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/checkout/demo_checkout_001"
                className="btn btn-primary btn-sm gap-1.5"
              >
                Try checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : user ? (
            <Link href="/dashboard" className="btn btn-primary btn-sm gap-1.5">
              Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-outline btn-sm border-base-300">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm gap-1.5">
                Get started <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="btn btn-ghost btn-sm btn-circle ml-auto text-base-content lg:hidden"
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
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-base-300 bg-base-100 lg:hidden"
          >
            <div className="space-y-1 px-5 pb-5 pt-2">
              {menus.map((menu) => (
                <details key={menu.label} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg py-2.5 text-sm font-medium">
                    {menu.label}
                    <ChevronDown className="h-4 w-4 text-base-content/40 transition group-open:rotate-180" />
                  </summary>
                  <div className="grid gap-0.5 pb-2">
                    {menu.items.map((item) => (
                      <Link
                        key={item.label}
                        href={localHref(item.href)}
                        onClick={() => setOpen(false)}
                        className="rounded-lg px-3 py-2 text-[12px] text-base-content/60 hover:bg-base-200"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </details>
              ))}
              <Link
                href={localHref("/#pricing")}
                onClick={() => setOpen(false)}
                className="block rounded-lg py-2.5 text-sm font-medium"
              >
                Pricing
              </Link>
              <div className="flex items-center justify-between border-t border-base-300 pt-3">
                <Link
                  href={languageHref}
                  data-no-translate
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-base-content/65"
                >
                  <Languages className="h-4 w-4" />
                  {languageLabel}
                </Link>
                <ThemeToggle />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {isStaticDemo ? (
                  <>
                    <a
                      href={staticDemoRepo}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline btn-sm border-base-300"
                    >
                      GitHub
                    </a>
                    <Link
                      href="/checkout/demo_checkout_001"
                      onClick={() => setOpen(false)}
                      className="btn btn-primary btn-sm"
                    >
                      Try checkout
                    </Link>
                  </>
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
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
