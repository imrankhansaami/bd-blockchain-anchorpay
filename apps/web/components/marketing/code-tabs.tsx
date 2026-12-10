"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/lib/api";
import { cn } from "@/lib/utils";

const snippets = {
  curl: {
    label: "cURL",
    code: `curl https://api.bdblockchainanchorpay.dev/v1/payments \\
  -H "X-API-Key: sk_test_..." \\
  -H "Idempotency-Key: order_1042_attempt_1" \\
  -H "Content-Type: application/json" \\
  -d '{
    "reference": "ORD-1042",
    "amount_minor": 480000,
    "currency": "BDT",
    "description": "Handwoven saree"
  }'`,
  },
  node: {
    label: "Node",
    code: `import { AnchorPay } from "@anchorpay/node";

const pay = new AnchorPay({
  apiKey: process.env.ANCHORPAY_KEY,
});

const payment = await pay.payments.create({
  reference: "ORD-1042",
  amountMinor: 480_000,
  currency: "BDT",
  description: "Handwoven saree",
});

return Response.redirect(payment.checkoutUrl);`,
  },
  python: {
    label: "Python",
    code: `from anchorpay import AnchorPay

client = AnchorPay(api_key=os.environ["ANCHORPAY_KEY"])

payment = client.payments.create(
    reference="ORD-1042",
    amount_minor=480_000,
    currency="BDT",
    description="Handwoven saree",
)

return redirect(payment.checkout_url)`,
  },
} as const;

type SnippetKey = keyof typeof snippets;

export function CodeTabs({ className }: { className?: string }) {
  const [active, setActive] = useState<SnippetKey>("curl");
  const [copied, setCopied] = useState(false);

  async function copy() {
    const ok = await copyText(snippets[active].code);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0a1412] shadow-2xl",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-1">
          {(Object.keys(snippets) as SnippetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActive(key)}
              className={cn(
                "rounded-md px-2.5 py-1 text-[11px] font-medium transition",
                active === key
                  ? "bg-white/10 text-emerald-200"
                  : "text-white/40 hover:text-white/70",
              )}
            >
              {snippets[key].label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="mono hidden text-[10px] text-white/30 sm:block">
            POST /v1/payments
          </span>
          <button
            type="button"
            onClick={copy}
            className="btn btn-ghost btn-xs gap-1 text-white/50 hover:bg-white/10 hover:text-white"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <pre className="no-scrollbar overflow-x-auto p-4 text-[11.5px] leading-6 text-emerald-50/85">
        <code className="mono">{snippets[active].code}</code>
      </pre>
    </div>
  );
}
