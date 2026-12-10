"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "motion/react";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Banknote,
  Globe2,
  Landmark,
  Plane,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/motion/reveal";
import { assetPath } from "@/lib/base-path";
import { isStaticDemo } from "@/lib/static-demo";

const corridors = [
  {
    code: "USD",
    label: "United States",
    flag: "US",
    rate: 122.4,
    fee: 1_850,
    arrival: "Same day",
    receive: "$980.39",
  },
  {
    code: "AED",
    label: "United Arab Emirates",
    flag: "AE",
    rate: 33.32,
    fee: 1_650,
    arrival: "Next day",
    receive: "AED 3,600.24",
  },
  {
    code: "SGD",
    label: "Singapore",
    flag: "SG",
    rate: 91.1,
    fee: 1_750,
    arrival: "Same day",
    receive: "S$1,317.23",
  },
  {
    code: "EUR",
    label: "Eurozone",
    flag: "EU",
    rate: 132.8,
    fee: 1_950,
    arrival: "1–2 days",
    receive: "€903.61",
  },
];

export function Corridors() {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useSafeReducedMotion();
  const [active, setActive] = useState(corridors[0]);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const videoY = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  const videoScale = useTransform(scrollYProgress, [0, 1], [1.06, 1.13]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduce) {
      video.pause();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          video.play().catch(() => {
            // Autoplay can be denied by the browser; the poster remains visible.
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [reduce]);

  return (
    <section
      ref={ref}
      id="cross-border"
      className="relative overflow-hidden bg-ink text-white"
    >
      <motion.div
        className="absolute -inset-y-24 inset-x-0"
        style={reduce ? undefined : { y: videoY, scale: videoScale }}
        aria-hidden="true"
      >
        <video
          ref={videoRef}
          className="corridor-video h-full w-full object-cover opacity-70"
          muted
          loop
          playsInline
          preload="metadata"
          poster={assetPath("/video/corridors-city-poster.webp")}
        >
          <source src={assetPath("/video/corridors-city.mp4")} type="video/mp4" />
        </video>
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-ink/55" />
      <div className="absolute inset-0 bg-grid-dark opacity-25" />
      <div className="video-grain absolute inset-0" />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-16 lg:py-28">
        <Reveal>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
            <Globe2 className="h-3.5 w-3.5" /> Cross-border corridors
          </p>
          <h2 className="mt-3 max-w-xl text-3xl font-semibold leading-[1.06] tracking-[-0.03em] sm:text-4xl">
            Bangladesh to the world.
            <br />
            <span className="text-gradient-light">Settled with proof.</span>
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/55">
            Quote BDT to USD, AED, SGD or EUR with the fee and arrival time shown up front.
            Every payout intent carries a compliance checklist and a settlement trail your
            finance team can reconcile.
          </p>

          <div className="mt-7 grid max-w-lg gap-3 sm:grid-cols-2">
            {[
              [Banknote, "Indicative FX", "Rate + fee before you send"],
              [ShieldCheck, "Compliance", "Purpose, KYC and limit checks"],
              [Landmark, "AD bank rails", "Licensed corridor partner"],
              [BadgeCheck, "Proof-backed", "Settlement receipt on-chain"],
            ].map(([Icon, title, body]) => {
              const IconComponent = Icon as typeof Banknote;
              return (
                <div key={String(title)} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300">
                    <IconComponent className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-[11.5px] font-medium text-white/85">{String(title)}</p>
                    <p className="mt-0.5 text-[10px] leading-4 text-white/40">{String(body)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={isStaticDemo ? "/docs" : "/dashboard/cross-border"}
              className="btn btn-primary gap-2 border-0 bg-lime-300 text-ink hover:bg-lime-200"
            >
              {isStaticDemo ? "Read the corridor docs" : "Open the corridor desk"}{" "}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/docs#fx"
              className="btn btn-outline border-white/15 text-white hover:bg-white/10"
            >
              How FX quotes work
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="relative">
            <div className="absolute -inset-4 rounded-[32px] bg-emerald-400/[0.06] blur-2xl" />
            <div className="glass-dark relative rounded-3xl p-5 shadow-[0_40px_120px_-50px_rgba(0,0,0,0.9)] sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                    <Sparkles className="h-3 w-3" /> Indicative FX quote
                  </p>
                  <p className="mt-1 text-[11px] text-white/35">Dhaka → {active.label}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-medium text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" /> Live
                </span>
              </div>

              <div className="mt-5 grid grid-cols-4 gap-1.5">
                {corridors.map((corridor) => (
                  <button
                    key={corridor.code}
                    type="button"
                    onClick={() => setActive(corridor)}
                    aria-pressed={active.code === corridor.code}
                    className={cn(
                      "rounded-lg border px-1 py-2 text-[10px] font-semibold transition-all duration-200",
                      active.code === corridor.code
                        ? "border-lime-300/50 bg-lime-300/15 text-lime-200 shadow-[0_0_20px_-6px_rgba(163,230,53,0.5)]"
                        : "border-white/10 bg-white/[0.03] text-white/45 hover:border-white/20 hover:text-white/75",
                    )}
                  >
                    {corridor.code}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.14em] text-white/35">You send</p>
                    <p className="mt-1 text-2xl font-semibold tracking-tight">৳120,000.00</p>
                  </div>
                  <ArrowRight className="mb-1.5 h-4 w-4 shrink-0 text-emerald-300/60" />
                  <div className="text-right">
                    <p className="text-[9px] uppercase tracking-[0.14em] text-white/35">Recipient gets</p>
                    <p className="mt-1 text-2xl font-semibold tracking-tight text-lime-200">
                      {active.receive}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-white/45">
                  <span>
                    1 {active.code} = ৳{active.rate.toFixed(2)}
                  </span>
                  <span className="mono">fee ৳{active.fee.toLocaleString("en-US")}</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  ["Quote", "locked 15m", "done"],
                  ["Compliance", "checklist", "active"],
                  ["Payout", active.arrival, "next"],
                ].map(([title, subtitle, state], index) => (
                  <div
                    key={title}
                    className={cn(
                      "rounded-xl border p-2.5",
                      state === "done"
                        ? "border-emerald-400/20 bg-emerald-400/[0.06]"
                        : state === "active"
                          ? "border-lime-300/30 bg-lime-300/[0.07]"
                          : "border-white/10 bg-white/[0.02]",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "grid h-4 w-4 place-items-center rounded-full text-[8px]",
                          state === "done"
                            ? "bg-emerald-400/20 text-emerald-300"
                            : state === "active"
                              ? "bg-lime-300/20 text-lime-200"
                              : "bg-white/10 text-white/35",
                        )}
                      >
                        {state === "done" ? "✓" : index + 1}
                      </span>
                      <p className="text-[9.5px] font-medium text-white/80">{title}</p>
                    </div>
                    <p className="mt-1.5 text-[8.5px] leading-3 text-white/35">{subtitle}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[9px] text-white/30">
                  <Plane className="h-3 w-3 text-emerald-300/60" />
                  AD bank / licensed corridor partner
                </div>
                <Link
                  href={isStaticDemo ? "/docs" : "/dashboard/cross-border"}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300 hover:text-emerald-200"
                >
                  {isStaticDemo ? "Corridor docs" : "Create payout"}{" "}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>


          </div>
        </Reveal>
      </div>
    </section>
  );
}
