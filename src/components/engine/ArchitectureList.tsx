"use client";

import type { ArchitectureNode, NodeDiff } from "@/lib/engine/types";
import { ArchitectureNodeRow } from "./ArchitectureNodeRow";

/** Presentational — `revealedCount` is owned by the parent so it can key off it too. */
export function ArchitectureList({
  nodes,
  revealedCount,
  diff,
}: {
  nodes: ArchitectureNode[];
  revealedCount: number;
  diff?: NodeDiff[];
}) {
  const diffByKey = new Map((diff ?? []).map((d) => [d.key, d]));

  return (
    <div className="flex flex-col gap-2">
      {nodes.slice(0, revealedCount).map((node, i) => {
        const nodeDiff = diffByKey.get(node.key);
        return (
        <div key={node.key}>
          {/* Keying on diff status (not just node.key) forces a fresh mount
              when a node's added/removed/changed state changes across
              versions — that's what lets a just-changed row auto-open with
              its reasoning already visible instead of staying collapsed
              from an earlier, unrelated render. */}
          <ArchitectureNodeRow key={nodeDiff?.change ?? "unchanged"} node={node} index={i} diff={nodeDiff} />
          {i < nodes.length - 1 && i < revealedCount - 1 && (
            <div className="py-1 pl-6 font-mono text-xs text-ink-dim" aria-hidden>
              ↓
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
}
