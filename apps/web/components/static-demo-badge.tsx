"use client";

import { usePathname } from "next/navigation";
import { isStaticDemo, staticDemoRepo } from "@/lib/static-demo";

export function StaticDemoBadge() {
  const pathname = usePathname();
  if (!isStaticDemo) return null;
  if (
    pathname?.includes("/checkout") ||
    pathname?.includes("/invoice") ||
    pathname?.includes("/pitch") ||
    pathname?.includes("/verify")
  ) {
    return null;
  }

  const bangla = pathname?.includes("/bn") ?? false;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex justify-center px-4">
      <div className="pointer-events-auto max-w-full rounded-full border border-amber-300/70 bg-amber-50/95 px-3.5 py-1.5 text-center text-[10px] leading-4 text-amber-900 shadow-lg backdrop-blur">
        {bangla ? "গিটহাব পেজেস প্রিভিউ · " : "GitHub Pages preview · "}
        <a
          href={staticDemoRepo}
          target="_blank"
          rel="noreferrer"
          className="font-semibold underline underline-offset-2"
        >
          {bangla ? "সম্পূর্ণ স্যান্ডবক্স চালান" : "run the full sandbox"}
        </a>
      </div>
    </div>
  );
}
