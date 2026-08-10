"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useSessionStore } from "@/lib/state/sessionStore";

type Line = { text: string; tone: "mono-dim" | "mono-accent" | "sans" };

const LINES: Line[] = [
  { text: "AUTHENTICATING VISITOR…", tone: "mono-dim" },
  { text: "ACCESS GRANTED.", tone: "mono-accent" },
  { text: "Built after hours. Still running.", tone: "sans" },
];

const STEP_MS = 380;
const HOLD_MS = 450;

/**
 * Restrained on purpose (Blueprint §6): three lines, plain fades, no glitch
 * or typewriter-jitter effects, gone in well under 2 seconds. Kept short
 * deliberately (Phase 4, Priority 4) — a first-time visitor's "first five
 * seconds" budget starts the moment the tab opens, not after this finishes,
 * so this can set the tone without eating most of that window. Skippable
 * from the first frame, auto-skipped for returning visitors and
 * reduced-motion users.
 */
export function BootSequence() {
  const reduceMotion = useReducedMotion();
  const { isReturningVisitor, hydrated, hydrate, markVisited } = useSessionStore();
  const [visibleCount, setVisibleCount] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Derived, not stored: avoids an effect whose only job would be mirroring
  // these three values into a fourth piece of state.
  const shouldRun = hydrated ? !isReturningVisitor && !reduceMotion : null;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && (isReturningVisitor || reduceMotion)) markVisited();
  }, [hydrated, isReturningVisitor, reduceMotion, markVisited]);

  useEffect(() => {
    if (!shouldRun) return;
    const timers = LINES.map((_, i) =>
      setTimeout(() => setVisibleCount((c) => Math.max(c, i + 1)), i * STEP_MS + 200)
    );
    const finish = setTimeout(() => {
      markVisited();
      setDismissed(true);
    }, LINES.length * STEP_MS + HOLD_MS);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(finish);
    };
  }, [shouldRun, markVisited]);

  if (shouldRun === null || shouldRun === false || dismissed) return null;

  const skip = () => {
    markVisited();
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      <motion.div
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-bg px-6"
        role="status"
        aria-live="polite"
      >
        <div className="w-full max-w-md space-y-3">
          {LINES.map((line, i) => (
            <motion.p
              key={line.text}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: i < visibleCount ? 1 : 0, y: i < visibleCount ? 0 : 6 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className={
                line.tone === "mono-dim"
                  ? "font-mono text-xs tracking-wide text-ink-dim"
                  : line.tone === "mono-accent"
                  ? "font-mono text-xs tracking-wide text-accent"
                  : "pt-2 text-base text-ink-muted"
              }
            >
              {line.text}
            </motion.p>
          ))}
        </div>
        <button
          onClick={skip}
          className="absolute bottom-8 right-8 rounded px-3 py-2 font-mono text-xs text-ink-dim transition-colors hover:text-ink-muted"
        >
          skip →
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
