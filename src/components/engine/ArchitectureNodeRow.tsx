"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ArchitectureNode, NodeDiff } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const DIFF_LABEL: Record<Exclude<NodeDiff["change"], "unchanged">, string> = {
  added: "+ ADDED",
  removed: "− REMOVED",
  changed: "~ CHANGED",
};

export function ArchitectureNodeRow({
  node,
  index,
  diff,
}: {
  node: ArchitectureNode;
  index: number;
  diff?: NodeDiff;
}) {
  const showDiff = diff && diff.change !== "unchanged";
  // A node that just changed opens with the reasoning already visible — the
  // point (Priority 1 #3) is that a visitor can *see* why, not have to know
  // to click for it. Lazy initializer, not an effect: this only needs to
  // reflect the diff this row was created with.
  const [expanded, setExpanded] = useState(() => !!showDiff);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <button
        data-node-row
        onClick={() => setExpanded((e) => !e)}
        className={cn(
          "flex w-full items-start justify-between gap-4 rounded-md border px-4 py-3.5 text-left transition-colors focus-visible:border-accent/60 focus-visible:outline-none",
          node.included
            ? "border-border-strong bg-surface hover:border-accent/40"
            : "border-dashed border-border bg-transparent hover:border-border-strong"
        )}
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-ink-dim">{String(index + 1).padStart(2, "0")}</span>
            <span
              className={cn(
                "font-mono text-xs tracking-wide",
                node.included ? "text-ink" : "text-ink-dim"
              )}
            >
              {node.label}
            </span>
            {!node.included && (
              <span className="font-mono text-[10px] tracking-wide text-ink-dim/70">· not required</span>
            )}
            {diff && diff.change !== "unchanged" && (
              <span
                className={cn(
                  "rounded-full border px-1.5 py-0.5 font-mono text-[9px] tracking-wide",
                  diff.change === "removed"
                    ? "border-ink-dim/50 text-ink-dim"
                    : "border-accent/50 text-accent"
                )}
              >
                {DIFF_LABEL[diff.change]}
              </span>
            )}
          </div>
          {node.choice && <p className="mt-1 text-sm text-ink-muted">{node.choice}</p>}
        </div>
        <span className="font-mono text-xs text-ink-dim">{expanded ? "−" : "+"}</span>
      </button>

      {expanded && (
        <div className="ml-4 mt-2 space-y-3 border-l border-border pl-4 pb-2 pt-1">
          {showDiff && diff.reason && (
            <div>
              <p className="mb-1 font-mono text-[11px] tracking-wide text-accent">
                {diff.change === "removed" ? "WHY IT WAS REMOVED" : diff.change === "added" ? "WHY IT WAS ADDED" : "WHAT CHANGED"}
              </p>
              <p className="max-w-lg text-sm leading-relaxed text-ink">{diff.reason}</p>
            </div>
          )}
          <div>
            <p className="mb-1 font-mono text-[11px] tracking-wide text-ink-dim">WHY</p>
            <p className="max-w-lg text-sm leading-relaxed text-ink-muted">{node.why}</p>
          </div>
          {node.experience.length > 0 && (
            <div>
              <p className="mb-1 font-mono text-[11px] tracking-wide text-ink-dim">RELEVANT EXPERIENCE</p>
              <ul className="space-y-1">
                {node.experience.map((e) => (
                  <li key={e.label} className="text-sm">
                    {e.href ? (
                      <Link href={e.href} className="text-accent hover:underline">
                        → {e.label}
                      </Link>
                    ) : (
                      <span className="text-ink-muted">→ {e.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
