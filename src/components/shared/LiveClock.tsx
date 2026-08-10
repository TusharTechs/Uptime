"use client";

import { useLiveTime } from "@/lib/hooks/useLiveTime";

/**
 * A genuinely real clock, not a decorative one — it's one of the "meaningful
 * state changes" the environment uses to feel alive (Blueprint §2) without
 * fabricating any numbers. Renders nothing until mounted to avoid a
 * server/client time mismatch.
 */
export function LiveClock() {
  const time = useLiveTime();

  if (!time) return <span className="inline-block w-[74px]" aria-hidden />;

  return (
    <span className="font-mono text-xs text-ink-dim tabular-nums">
      {time} <span className="text-ink-dim/70">IST</span>
    </span>
  );
}
