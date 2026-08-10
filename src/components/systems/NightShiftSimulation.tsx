"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Stage {
  label: string;
  detail: string;
}

/**
 * Illustrative only — grounded in the real NightShift concepts already in
 * content/systems.ts (continuous Shopify Admin API monitoring, an
 * approval/trust workflow, an auditable action log), applied to a plausible
 * example incident. No claim is made that this incident happened (Phase 4,
 * Priority 3): the goal is showing the system behave like the thing it is,
 * not performing a fake production event.
 */
const STAGES: Stage[] = [
  {
    label: "INCIDENT DETECTED",
    detail:
      "Continuous monitoring against the Shopify Admin API flags an anomaly: conversion on one checkout path just dropped sharply in the last hour.",
  },
  {
    label: "DIAGNOSING",
    detail:
      "The agent pulls recent checkout sessions and order events for that path, isolating what's actually different about the ones that failed.",
  },
  {
    label: "ROOT CAUSE",
    detail:
      "A discount code's condition stopped matching for one customer segment after a store-side config change — orders aren't failing, they're just not getting the discount they should.",
  },
  {
    label: "RISK ASSESSMENT",
    detail:
      "Classified as low financial risk but customer-facing and easy to make worse by guessing — flagged for approval instead of auto-fixed.",
  },
  {
    label: "PROPOSED ACTION",
    detail:
      "Revert the discount condition to its last known-good state, and prepare a note for customers who checked out without it.",
  },
  {
    label: "APPROVAL",
    detail:
      "Held here — this is the trust boundary. Nothing customer-facing or financial ships without a merchant approving it first.",
  },
  {
    label: "RESOLUTION",
    detail:
      "Once approved: the condition is reverted, the action is logged with a before/after state, and the merchant can see exactly what changed and why.",
  },
];

export function NightShiftSimulation() {
  const [step, setStep] = useState(0);
  const atEnd = step === STAGES.length - 1;

  return (
    <div className="border-t border-border px-6 py-10 lg:px-12 lg:py-14">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <p className="font-mono text-xs tracking-wide text-accent">SIMULATION</p>
        <span className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-dim">
          ILLUSTRATIVE EXAMPLE — NOT A LIVE INCIDENT
        </span>
      </div>
      <p className="mb-8 max-w-lg text-sm leading-relaxed text-ink-muted">
        A walk-through of how NightShift would work an incident, stage by stage — built from the same
        agent behavior, approval workflow, and audit log described above, not a separate demo.
      </p>

      <ol className="max-w-xl space-y-1.5">
        {STAGES.map((stage, i) => {
          const state = i < step ? "past" : i === step ? "current" : "future";
          return (
            <li key={stage.label}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border px-4 py-3 text-left transition-colors",
                  state === "current"
                    ? "border-accent/50 bg-surface"
                    : "border-transparent hover:border-border-strong"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 font-mono text-xs",
                    state === "future" ? "text-ink-dim/60" : "text-ink-dim"
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <span
                    className={cn(
                      "font-mono text-xs tracking-wide",
                      state === "current" ? "text-accent" : state === "past" ? "text-ink-muted" : "text-ink-dim/70"
                    )}
                  >
                    {stage.label}
                  </span>
                  {state === "current" && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="mt-1.5 max-w-md text-sm leading-relaxed text-ink"
                    >
                      {stage.detail}
                    </motion.p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!atEnd ? (
          <button
            onClick={() => setStep((s) => Math.min(s + 1, STAGES.length - 1))}
            className="rounded-md border border-border-strong px-4 py-2 font-mono text-xs text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
          >
            NEXT STAGE →
          </button>
        ) : (
          <button
            onClick={() => setStep(0)}
            className="font-mono text-xs text-ink-dim transition-colors hover:text-accent"
          >
            ↺ restart the walk-through
          </button>
        )}
        <span className="font-mono text-xs text-ink-dim">
          the approval step is the point — nothing here ships to a customer without it
        </span>
      </div>
    </div>
  );
}
