"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { cn } from "@/lib/utils";

/**
 * Thin wrapper around the DotLottie React player.
 * Respects reduced-motion preferences and falls back to a static icon.
 */
export function Lottie({
  src,
  label,
  className,
  loop = true,
  autoplay = true,
  fallback = null,
}: {
  src: string;
  label: string;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
  fallback?: ReactNode;
}) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  if (reducedMotion) return <>{fallback}</>;

  return (
    <div className={cn("pointer-events-none", className)} role="img" aria-label={label}>
      <DotLottieReact src={src} loop={loop} autoplay={autoplay} className="h-full w-full" />
    </div>
  );
}
