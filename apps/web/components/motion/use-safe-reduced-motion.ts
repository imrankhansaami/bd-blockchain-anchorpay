"use client";

import { useEffect, useState } from "react";

/**
 * Reduced-motion preference that stays false during server rendering and the
 * first client render, then settles to the real preference after mount. This
 * keeps markup identical through hydration while still honouring the setting.
 */
export function useSafeReducedMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduce;
}
