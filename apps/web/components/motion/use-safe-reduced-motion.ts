"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * Reduced-motion preference that stays false during server rendering and the
 * first client render, then settles to the real preference. This keeps markup
 * identical through hydration while still honouring the user's setting.
 */
export function useSafeReducedMotion() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted ? Boolean(reduce) : false;
}
