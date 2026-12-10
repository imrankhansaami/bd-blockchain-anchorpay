"use client";

import { useEffect, useRef } from "react";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";

/**
 * Muted background video that only plays while visible and never autoplays
 * when the visitor prefers reduced motion. The poster is the fallback frame.
 */
export function AmbientVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduce = useSafeReducedMotion();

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
            // Autoplay can be denied; keep the poster visible.
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [reduce]);

  return (
    <video
      ref={videoRef}
      className={className}
      muted
      loop
      playsInline
      preload="metadata"
      poster={poster}
      aria-hidden="true"
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
