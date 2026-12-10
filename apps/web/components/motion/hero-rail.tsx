"use client";

import { useEffect, useRef } from "react";
import { animate, createDrawable } from "animejs";
import { useInView } from "motion/react";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";

const steps = ["Checkout", "Ledger", "Bank payout", "Proof"];

export function HeroRail() {
  const rootRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const inView = useInView(rootRef, { once: true, margin: "-40px" });
  const reduce = useSafeReducedMotion();

  useEffect(() => {
    if (!inView || reduce) return;
    const path = pathRef.current;
    if (!path) return;

    const [drawable] = createDrawable(path, 0, 0);
    const draw = animate(drawable, {
      draw: ["0 0", "1 1"],
      duration: 1600,
      delay: 300,
      ease: "inOutSine",
    });

    const dots = dotRefs.current
      .filter((dot): dot is HTMLSpanElement => Boolean(dot))
      .map((dot, index) =>
        animate(dot, {
          left: ["0%", "100%"],
          duration: 2800,
          delay: index * 900,
          loop: true,
          ease: "linear",
        }),
      );

    return () => {
      draw.pause();
      dots.forEach((dot) => dot.pause());
    };
  }, [inView, reduce]);

  return (
    <div ref={rootRef} className="max-w-lg">
      <div className="flex items-center justify-between text-[9px] font-medium uppercase tracking-[0.14em] text-white/45">
        {steps.map((step) => (
          <span key={step} className="inline-flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full bg-emerald-400/80" />
            {step}
          </span>
        ))}
      </div>
      <div className="relative mt-2 h-2 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
        <svg
          className="h-full w-full overflow-visible"
          viewBox="0 0 100 8"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 0 4 H 100"
            fill="none"
            stroke="rgba(110, 231, 183, 0.16)"
            strokeWidth="1"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={pathRef}
            d="M 0 4 H 100"
            fill="none"
            stroke="url(#hero-rail-gradient)"
            strokeWidth="1.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <defs>
            <linearGradient id="hero-rail-gradient" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="55%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#a3e635" />
            </linearGradient>
          </defs>
        </svg>
        {[0, 1].map((index) => (
          <span
            key={index}
            ref={(node) => {
              dotRefs.current[index] = node;
            }}
            className="flow-packet absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-lime-300 shadow-[0_0_8px_2px_rgba(163,230,53,0.55)]"
            style={{ left: "0%" }}
          />
        ))}
      </div>
    </div>
  );
}
