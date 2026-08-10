"use client";

import { useState } from "react";
import type { ArchitectureResult } from "@/lib/engine/types";
import { buildShareUrl } from "@/lib/engine/buildLink";

/**
 * "Fork This Build" + a receipt, unified: because generation is a pure
 * function of {raw text, constraints}, the link IS the save file — nothing
 * server-side to store, nothing that can drift from what's actually shown.
 */
export function BuildReceipt({ result }: { result: ArchitectureResult }) {
  const [copied, setCopied] = useState(false);
  const included = result.nodes.filter((n) => n.included);
  const { timeline, teamSize, risk } = result.requirement.constraints;

  const copyLink = async () => {
    try {
      const url = buildShareUrl({ raw: result.requirement.raw, constraints: result.requirement.constraints });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable in this browser — nothing to fall back to here
    }
  };

  return (
    <div className="mx-6 mt-8 max-w-md rounded-md border border-dashed border-border-strong bg-surface/60 px-5 py-4 font-mono text-xs lg:mx-12">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border pb-2.5">
        <span className="tracking-wide text-ink-dim">BUILD RECEIPT</span>
        <span className="text-ink-dim/80">
          {timeline} · {teamSize} · {risk}
        </span>
      </div>
      <p className="mt-2.5 text-ink-muted">&ldquo;{result.requirement.raw}&rdquo;</p>
      <p className="mt-1 text-ink-dim">
        {included.length} of {result.nodes.length} nodes included
      </p>
      <button
        onClick={copyLink}
        className="mt-3 w-full rounded border border-border-strong px-3 py-2 text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
      >
        {copied ? "LINK COPIED — SAME INPUT, SAME BUILD, EVERY TIME" : "COPY LINK TO THIS BUILD →"}
      </button>
    </div>
  );
}
