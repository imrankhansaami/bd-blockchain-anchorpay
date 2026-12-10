import Link from "next/link";
import { ArrowUpRight, Briefcase, Code2, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { staticDemoRepo } from "@/lib/static-demo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Payment gateway", href: "/#features" },
      { label: "Payment methods", href: "/#payment-methods" },
      { label: "EMI & Bangla QR", href: "/#payment-methods" },
      { label: "Settlements", href: "/#features" },
      { label: "Marketplace escrow", href: "/#features" },
      { label: "Cross-border payouts", href: "/#features" },
      { label: "Pricing", href: "/#pricing" },
    ],
  },
  {
    title: "Developers",
    links: [
      { label: "Documentation", href: "/docs" },
      { label: "API reference", href: "/docs#api" },
      { label: "SDKs", href: "/docs#sdks" },
      { label: "Status", href: "/status" },
      { label: "Verify a proof", href: "/verify" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/#about" },
      { label: "Security", href: "/#security" },
      { label: "Contact", href: "mailto:hello@anchorpay.dev" },
      { label: "Careers", href: "mailto:careers@anchorpay.dev" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Refund policy", href: "/refunds" },
      { label: "Compliance", href: "/#security" },
    ],
  },
];

export function SiteFooter({ locale = "en" }: { locale?: "en" | "bn" }) {
  const homeHref = locale === "bn" ? "/bn" : "/";
  const localHref = (href: string) =>
    locale === "bn" && href.startsWith("/#") ? `/bn${href.slice(1)}` : href;

  return (
    <footer className="border-t border-white/10 bg-ink text-white">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo href={homeHref} textClassName="text-white" />
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/55">
              Payments you can verify. A merchant gateway for Bangladeshi marketplaces,
              with double-entry settlement and permissioned on-chain proofs.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/65">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              Licence-ready architecture · PCI DSS scope
            </div>
            <div className="mt-5 flex items-center gap-2">
              <a
                href={staticDemoRepo}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm btn-circle text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="GitHub"
              >
                <Code2 className="h-4 w-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm btn-circle text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="LinkedIn"
              >
                <Briefcase className="h-4 w-4" />
              </a>
              <Link
                href="/status"
                className="ml-2 inline-flex items-center gap-1 text-xs text-white/50 hover:text-white"
              >
                All systems <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
                  {column.title}
                </p>
                <ul className="mt-3 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={localHref(link.href)}
                        className="text-sm text-white/60 transition hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 BD Blockchain AnchorPay. A reference implementation, not a licensed payment
            service. Motion by{" "}
            <a
              href="https://lottiefiles.com"
              target="_blank"
              rel="noreferrer"
              className="text-white/55 underline-offset-2 hover:text-white hover:underline"
            >
              LottieFiles
            </a>
            . Stock video by{" "}
            <a
              href="https://www.pexels.com"
              target="_blank"
              rel="noreferrer"
              className="text-white/55 underline-offset-2 hover:text-white hover:underline"
            >
              Pexels
            </a>
            .
          </p>
          <p className="max-w-xl">
            Live payment services require a Bangladesh Bank licence or licensed partner, bank/MFS
            agreements and PCI DSS validation. Crypto is not used; only permissioned settlement
            proofs.
          </p>
        </div>
      </div>
    </footer>
  );
}
