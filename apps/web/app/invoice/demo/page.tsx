"use client";

import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Printer, ReceiptText, ShieldCheck } from "lucide-react";
import { SiteNav } from "@/components/marketing/site-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { formatMoney } from "@/lib/format";

const lineItems = [
  {
    description: "Handwoven jamdani saree",
    detail: "Dhaka Craft · SKU JMD-1042",
    quantity: 1,
    amount: 480_000,
  },
];

export default function InvoiceDemoPage() {
  const total = lineItems.reduce((sum, item) => sum + item.amount * item.quantity, 0);

  return (
    <div className="min-h-screen bg-base-200">
      <SiteNav />
      <main className="mx-auto max-w-4xl px-5 py-14 sm:px-8 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
              Payment invoice · demo
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em]">Invoice INV-2026-1042</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-base-content/55">
              A shareable invoice with a hosted checkout, partial-payment notes and a printable
              PDF view. This is a static sandbox invoice.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-outline btn-sm gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>

        <div className="mt-8 overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-soft">
          <div className="flex flex-wrap items-start justify-between gap-5 border-b border-base-300 p-6 sm:p-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-teal to-emerald-500 text-white">
                  <ReceiptText className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Nokshi Mart Limited</p>
                  <p className="text-[10px] text-base-content/40">Dhaka, Bangladesh</p>
                </div>
              </div>
              <p className="mt-4 text-[11px] leading-5 text-base-content/45">
                Billed to
                <br />
                <span className="font-medium text-base-content/70">Ayesha Rahman</span>
                <br />
                ayesha@example.com
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.14em] text-base-content/35">Amount due</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">{formatMoney(total)}</p>
              <p className="mt-1 text-[10px] text-base-content/40">Due 18 December 2026</p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-medium text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Awaiting payment
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-base-300 text-[9px] uppercase tracking-[0.12em] text-base-content/35">
                    <th className="pb-2">Description</th>
                    <th className="pb-2 text-center">Qty</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item) => (
                    <tr key={item.description} className="border-b border-base-200">
                      <td className="py-3">
                        <p className="font-medium">{item.description}</p>
                        <p className="mt-0.5 text-[10px] text-base-content/40">{item.detail}</p>
                      </td>
                      <td className="py-3 text-center">{item.quantity}</td>
                      <td className="py-3 text-right font-medium">{formatMoney(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 ml-auto max-w-xs space-y-2 text-[11px]">
              <div className="flex items-center justify-between text-base-content/50">
                <span>Subtotal</span>
                <span>{formatMoney(total)}</span>
              </div>
              <div className="flex items-center justify-between text-base-content/50">
                <span>Processing fee</span>
                <span>৳0.00</span>
              </div>
              <div className="flex items-center justify-between border-t border-base-300 pt-2 text-sm font-semibold">
                <span>Total due</span>
                <span>{formatMoney(total)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/checkout/demo_checkout_001" className="btn btn-primary gap-1.5">
                Pay invoice <ArrowUpRight className="h-4 w-4" />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-[10px] text-base-content/40">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Hosted checkout · no card data on the merchant server
              </span>
            </div>

            <div className="mt-6 grid gap-2 border-t border-base-300 pt-4 text-[10px] text-base-content/45 sm:grid-cols-3">
              {[
                "Partial payments and tips supported",
                "Email, SMS and shared-link delivery",
                "Automatic payment reminders",
              ].map((item) => (
                <span key={item} className="inline-flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[9px] text-base-content/35">
          Demo invoice. The checkout uses a fixed sandbox amount and no real money moves.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
