"use client";

import { useActivityStore } from "@/lib/state/activityStore";
import { useEngineStore } from "@/lib/state/engineStore";
import { useLiveTime } from "@/lib/hooks/useLiveTime";

/**
 * The homepage's "alive, not decorated" element (brief §1). Every line is
 * either a real session event or a real, current piece of Engine state —
 * nothing here is a fabricated metric.
 */
export function ActivityFeed() {
  const entries = useActivityStore((s) => s.entries);
  const engineResult = useEngineStore((s) => s.result);
  const now = useLiveTime();
  const recent = entries.slice(-4);

  return (
    <div className="max-w-md rounded-md border border-border bg-surface/50 px-4 py-3.5">
      <p className="mb-2.5 font-mono text-[11px] tracking-wide text-ink-dim">SYSTEM ACTIVITY</p>
      <div className="space-y-1.5">
        {recent.map((e) => (
          <div key={e.id} className="flex gap-3 font-mono text-[11px]">
            <span className="shrink-0 text-ink-dim/70 tabular-nums">{e.time}</span>
            <span className="shrink-0 text-ink-dim">{e.source}</span>
            <span className="truncate text-ink-muted">{e.message}</span>
          </div>
        ))}
        <div className="flex gap-3 font-mono text-[11px]">
          <span className="shrink-0 text-ink-dim/70 tabular-nums">{now ?? "--:--:--"}</span>
          <span className="shrink-0 text-accent">ENGINE</span>
          <span className="truncate text-ink-muted">
            {engineResult ? "holding one architecture, ready to challenge" : "waiting for a problem"}
          </span>
        </div>
      </div>
    </div>
  );
}
