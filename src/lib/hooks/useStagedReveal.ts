"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * Reveals `itemCount` items one at a time, `stepMs` apart — the shared
 * "structural motion" primitive behind the boot sequence, the parse
 * readout, and the architecture build (Blueprint §19). Collapses to
 * instant under prefers-reduced-motion.
 */
export function useStagedReveal(itemCount: number, stepMs = 400, startDelayMs = 150) {
  const reduceMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (itemCount === 0) {
      const t = setTimeout(() => setVisibleCount(0), 0);
      return () => clearTimeout(t);
    }
    if (reduceMotion) {
      const t = setTimeout(() => setVisibleCount(itemCount), 0);
      return () => clearTimeout(t);
    }
    const timers = Array.from({ length: itemCount }, (_, i) =>
      setTimeout(() => setVisibleCount((c) => Math.max(c, i + 1)), startDelayMs + i * stepMs)
    );
    return () => timers.forEach(clearTimeout);
  }, [itemCount, stepMs, startDelayMs, reduceMotion]);

  return visibleCount;
}
