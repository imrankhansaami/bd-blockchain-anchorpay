"use client";

import { useEffect, useRef } from "react";
import { animate, createDrawable } from "animejs";
import { useInView } from "motion/react";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import { CreditCard, Landmark, Layers3, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: CreditCard,
    title: "Checkout",
    detail: "Card · bKash · Nagad",
    meta: "1.8s",
  },
  {
    icon: Layers3,
    title: "Ledger",
    detail: "Double-entry journal",
    meta: "balanced",
  },
  {
    icon: Landmark,
    title: "Settlement",
    detail: "T+0 / T+1 bank batch",
    meta: "৳4,694.40",
  },
  {
    icon: ShieldCheck,
    title: "Anchor",
    detail: "Merkle proof on-chain",
    meta: "verified",
  },
];

export function SettlementFlow({
  eyebrow = "Live settlement pipeline",
  title = "One payment. Four proofs.",
  description = "Watch a taka move from checkout to a bank batch and an anchored Merkle root — every hop recorded, every balance reconciled.",
  badge = "Anime.js · animated flow",
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  badge?: string;
} = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const packetRefs = useRef<Array<HTMLDivElement | null>>([]);
  const inView = useInView(rootRef, { once: true, margin: "-100px" });
  const reduce = useSafeReducedMotion();

  useEffect(() => {
    if (!inView || reduce) return;
    const path = pathRef.current;
    if (!path) return;

    const [drawable] = createDrawable(path, 0, 0);
    const draw = animate(drawable, {
      draw: ["0 0", "1 1"],
      duration: 1800,
      ease: "inOutSine",
    });

    const packets = packetRefs.current
      .filter((packet): packet is HTMLDivElement => Boolean(packet))
      .map((packet, index) =>
        animate(packet, {
          left: ["0%", "100%"],
          duration: 3600,
          delay: index * 820,
          loop: true,
          ease: "linear",
        }),
      );

    return () => {
      draw.pause();
      packets.forEach((packet) => packet.pause());
    };
  }, [inView, reduce]);

  return (
    <div
      ref={rootRef}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#07110f] p-6 text-white shadow-[0_40px_120px_-50px_rgba(16,185,129,0.5)] sm:p-8"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid-dark opacity-30" />
      <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> {eyebrow}
          </p>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] sm:text-2xl">{title}</h3>
          <p className="mt-1.5 max-w-lg text-[12px] leading-6 text-white/45">{description}</p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-medium text-emerald-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
          {badge}
        </span>
      </div>

      <div className="relative mt-9 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
        <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-6 hidden h-4 -translate-y-1/2 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)] sm:block">
          <svg
            className="h-full w-full overflow-visible"
            viewBox="0 0 100 20"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 0 10 H 100"
              fill="none"
              stroke="rgba(110, 231, 183, 0.22)"
              strokeWidth="1"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              ref={pathRef}
              d="M 0 10 H 100"
              fill="none"
              stroke="url(#flow-gradient)"
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <defs>
              <linearGradient id="flow-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
                <stop offset="0%" stopColor="#2dd4bf" />
                <stop offset="50%" stopColor="#6ee7b7" />
                <stop offset="100%" stopColor="#a3e635" />
              </linearGradient>
            </defs>
          </svg>
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              ref={(node) => {
                packetRefs.current[index] = node;
              }}
              className="flow-packet absolute top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-lime-300 shadow-[0_0_10px_2px_rgba(163,230,53,0.65)]"
              style={{ left: "0%" }}
            />
          ))}
        </div>

        {steps.map((step, index) => (
          <div key={step.title} className="relative z-10">
            <div
              className={cn(
                "flow-node grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-emerald-300",
                index === 3 && "border-emerald-400/25 bg-emerald-400/10 text-lime-300",
              )}
              style={{ animationDelay: `${index * 0.35}s` }}
            >
              <step.icon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-[12px] font-semibold text-white">{step.title}</p>
            <p className="mt-0.5 text-[10px] leading-4 text-white/40">{step.detail}</p>
            <p className="mono mt-2 text-[9px] uppercase tracking-[0.12em] text-emerald-300/70">
              {step.meta}
            </p>
          </div>
        ))}
      </div>

      <div className="relative mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[10px] text-white/35">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-emerald-400" /> Idempotent capture
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-emerald-400" /> Balanced journal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-emerald-400" /> Anchored proof
        </span>
        <span className="mono ml-auto hidden text-white/25 sm:inline">
          batch_2026_12_10 · 42 items
        </span>
      </div>
    </div>
  );
}
