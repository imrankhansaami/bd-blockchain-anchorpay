"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import { assetPath } from "@/lib/base-path";
import { isStaticDemo } from "@/lib/static-demo";
import { ArrowRight, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";
import { HeroRail } from "@/components/motion/hero-rail";
import { Magnetic } from "@/components/motion/magnetic";
import { Counter, TiltCard } from "@/components/motion/reveal";

const HeroOrbit = dynamic(() => import("@/components/motion/hero-orbit"), {
  ssr: false,
  loading: () => null,
});

const words = ["Payments", "you", "can"];

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.075, delayChildren: 0.12 } },
};

const word = {
  hidden: { opacity: 0, y: 28, filter: "blur(10px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const ticker = [
  "T+0 settlement · ৳4,694.40 anchored",
  "bKash capture · ৳1,250.00",
  "Escrow released · ESC-1002",
  "Proof 0x8f3a…c21d verified",
  "Cross-border AED 2,040.81 queued",
  "T+1 bank payout · City Bank",
  "Merkle batch · 42 payments",
  "Settlement proof · 0x3018…3c6a",
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showOrbit, setShowOrbit] = useState(false);
  const reduce = useSafeReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const videoY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -52]);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0.2]);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setShowOrbit(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reduce) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Autoplay may be blocked; the poster remains visible.
      });
    }
  }, [reduce]);

  return (
    <section ref={ref} className="relative overflow-hidden bg-ink text-white">
      <motion.div
        className="absolute -inset-y-28 inset-x-0"
        style={reduce ? undefined : { y: videoY }}
        aria-hidden="true"
      >
        <video
          ref={videoRef}
          className="hero-video h-full w-full object-cover opacity-65"
          autoPlay={!reduce}
          muted
          loop
          playsInline
          preload="metadata"
          poster={assetPath("/video/hero-poster.webp")}
        >
          <source src={assetPath("/video/hero-network.mp4")} type="video/mp4" />
        </video>
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/75 to-ink/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
      <div className="absolute inset-0 bg-grid-dark opacity-45" />
      <div className="video-grain absolute inset-0" />
      {showOrbit && !reduce ? (
        <HeroOrbit className="pointer-events-none absolute -right-28 top-12 hidden h-[640px] w-[640px] opacity-70 mix-blend-screen [mask-image:radial-gradient(ellipse_at_center,black_8%,transparent_70%)] lg:block" />
      ) : null}
      <motion.div
        className="absolute -left-40 top-40 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl"
        style={reduce ? undefined : { opacity: glowOpacity }}
      />

      <div className="relative mx-auto grid max-w-7xl gap-14 px-5 pb-10 pt-16 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-10 lg:pt-24">
        <motion.div initial="hidden" animate="show" variants={container}>
          <motion.div
            variants={fadeUp}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-medium text-emerald-200 backdrop-blur"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
            {isStaticDemo ? "GitHub Pages preview" : "Sandbox live"} · Bangladesh + cross-border
            <span className="text-emerald-200/40">·</span>
            <span className="text-emerald-100/70">v1.0</span>
          </motion.div>

          <h1 className="mt-6 text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[68px]">
            {words.map((item) => (
              <motion.span key={item} variants={word} className="mr-[0.22em] inline-block">
                {item}
              </motion.span>
            ))}
            <br />
            <motion.span variants={word} className="text-gradient-light inline-block">
              verify.
            </motion.span>
          </h1>

          <motion.p
            variants={fadeUp}
            className="mt-5 max-w-xl text-[15px] leading-7 text-white/60 sm:text-base"
          >
            A merchant gateway for Bangladeshi marketplaces. Cards, bKash, Nagad and
            cross-border payouts — with T+0 settlement, double-entry books and a Merkle
            proof for every taka.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-7 flex flex-wrap items-center gap-3">
            <Magnetic strength={6}>
              <motion.div whileHover={{ scale: 1.025 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href={isStaticDemo ? "/checkout/demo_checkout_001" : "/register"}
                  className="btn btn-primary gap-2 px-5"
                >
                  {isStaticDemo ? "Try the checkout demo" : "Start accepting payments"}{" "}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
            </Magnetic>
            <Magnetic strength={6}>
              <motion.div whileHover={{ scale: 1.025 }} whileTap={{ scale: 0.98 }}>
                <Link
                  href={isStaticDemo ? "/docs" : "/checkout/demo_checkout_001"}
                  className="btn btn-outline gap-2 border-white/15 bg-white/5 px-5 text-white hover:border-white/30 hover:bg-white/10"
                >
                  {isStaticDemo ? "Read the docs" : "See a live checkout"}
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </motion.div>
            </Magnetic>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-white/40"
          >
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-300" /> No setup fee in sandbox
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-300" /> T+0/T+1 settlement
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-300" /> PCI DSS-ready scope
            </span>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-10 grid max-w-lg grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:grid-cols-4"
          >
            {[
              { value: 2.4, decimals: 1, suffix: "M+", label: "sandbox volume" },
              { value: 99.99, decimals: 2, suffix: "%", label: "target uptime" },
              { value: null, text: "T+0", label: "settlement" },
              { value: 2.0, decimals: 1, suffix: "%", label: "MFS fee" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-lg font-semibold tracking-tight text-white">
                  {stat.value === null ? (
                    stat.text
                  ) : (
                    <Counter
                      to={stat.value}
                      decimals={stat.decimals}
                      suffix={stat.suffix}
                    />
                  )}
                </p>
                <p className="mt-0.5 text-[10px] uppercase tracking-wider text-white/35">
                  {stat.label}
                </p>
              </div>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} className="mt-7">
            <HeroRail />
          </motion.div>
        </motion.div>

        <motion.div
          className="relative lg:pl-4"
          style={reduce ? undefined : { y: contentY }}
        >
          <TiltCard intensity={4}>
            <DashboardPreview />
          </TiltCard>
          <div className="mt-5 flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.18em] text-white/30 lg:justify-start">
            <ShieldCheck className="h-3 w-3 text-emerald-300/70" />
            Live settlement ledger · permissioned proofs
          </div>
        </motion.div>
      </div>

      <div className="relative border-t border-white/10 bg-ink/70 backdrop-blur">
        <div className="marquee flex overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="animate-marquee flex shrink-0 items-center gap-8 pr-8"
              aria-hidden={copy === 1}
            >
              {ticker.map((item) => (
                <span
                  key={`${copy}-${item}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap text-[9.5px] uppercase tracking-[0.12em] text-white/35"
                >
                  <span className="h-1 w-1 rounded-full bg-emerald-400" />
                  {item}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
