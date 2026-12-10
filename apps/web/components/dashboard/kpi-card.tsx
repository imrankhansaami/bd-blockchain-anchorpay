import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (!values.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * 100;
      const y = 30 - ((value - min) / range) * 26;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn("h-8 w-full", className)}>
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  hint,
  spark,
  tone = "teal",
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  spark?: number[];
  tone?: "teal" | "emerald" | "amber" | "sky";
}) {
  const tones = {
    teal: "bg-teal-50 text-teal-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
  };
  return (
    <div className="rounded-2xl border border-base-300 bg-white p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-teal-700/20 hover:shadow-[0_22px_45px_-32px_rgba(15,118,110,0.45)] sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-base-content/40">
          {label}
        </p>
        <span className={cn("grid h-8 w-8 place-items-center rounded-lg", tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-[22px] font-semibold tracking-[-0.03em]">{value}</p>
      {spark ? (
        <div className={cn("mt-1", tones[tone].split(" ")[1])}>
          <Sparkline values={spark} />
        </div>
      ) : null}
      {hint ? <p className="mt-1 text-[10px] text-base-content/35">{hint}</p> : null}
    </div>
  );
}
