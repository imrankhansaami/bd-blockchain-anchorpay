import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="anchor" className="grid min-h-screen bg-sand lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-grid-dark opacity-50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(16,185,129,0.2),transparent_60%)]" />
        <div className="relative">
          <Logo textClassName="text-white" />
          <div className="mt-20 max-w-md">
            <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" /> Sandbox is live
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.04em]">
              Payments you can
              <br />
              <span className="text-gradient-light">verify.</span>
            </h1>
            <p className="mt-4 text-sm leading-7 text-white/55">
              Run a real payment flow, create a settlement batch and verify its Merkle proof —
              all inside the sandbox.
            </p>
            <ul className="mt-8 space-y-3">
              {[
                "T+0/T+1 settlement ledger",
                "Marketplace escrow with disputes",
                "Cross-border quotes and payouts",
                "Permissioned chain proofs",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[12.5px] text-white/65">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/15 text-emerald-300">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold">Settlement anchored</p>
              <p className="mono text-[9px] text-white/35">batch_2026_12_09 · 0x8f3a…c21d</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg bg-black/20 px-3 py-2 text-[10px]">
            <span className="text-white/45">42 payments · ৳128,420.00</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Check className="h-3 w-3" /> Verified
            </span>
          </div>
        </div>

        <p className="relative text-[10px] text-white/30">
          BD Blockchain AnchorPay reference implementation · Not a licensed payment service
        </p>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-base-content/50 hover:text-base-content"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <div className="px-5 py-5 text-center text-[10px] text-base-content/35 sm:px-8">
          By continuing you agree to the sandbox terms. No real money moves in this environment.
        </div>
      </main>
    </div>
  );
}
