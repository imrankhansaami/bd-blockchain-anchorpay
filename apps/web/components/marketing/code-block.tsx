"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { copyText } from "@/lib/api";
import { cn } from "@/lib/utils";

export function CodeBlock({
  code,
  language = "bash",
  filename,
  className,
}: {
  code: string;
  language?: string;
  filename?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const ok = await copyText(code);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className={cn("overflow-hidden rounded-xl border border-white/10 bg-[#0a1412]", className)}>
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="mono text-[9.5px] text-white/35">{filename ?? language}</span>
        <button
          type="button"
          onClick={copy}
          className="btn btn-ghost btn-xs gap-1 text-white/45 hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="mono overflow-x-auto p-3.5 text-[11px] leading-6 text-emerald-50/80">
        <code>{code}</code>
      </pre>
    </div>
  );
}
