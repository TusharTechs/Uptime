import Link from "next/link";
import type { ArchitectureResult } from "@/lib/engine/types";
import { computeCredibility } from "@/lib/engine/credibility";

export function CredibilityRollup({ result }: { result: ArchitectureResult }) {
  const rollup = computeCredibility(result);
  if (!rollup) return null;

  return (
    <div className="mx-6 mt-6 max-w-xl rounded-md border border-border bg-surface/40 px-5 py-4 lg:mx-12">
      <p className="mb-3 font-mono text-[11px] tracking-wide text-ink-dim">ARCHITECTURE GROUNDED IN</p>
      <ul className="space-y-2">
        {rollup.sources.map((s) => (
          <li key={s.label} className="flex items-baseline gap-2 font-mono text-sm">
            {s.href ? (
              <Link href={s.href} className="text-accent hover:underline">
                {s.label}
              </Link>
            ) : (
              <span className="text-ink-muted">{s.label}</span>
            )}
            <span className="min-w-[1.5rem] flex-1 border-b border-dotted border-border-strong" aria-hidden />
            <span className="whitespace-nowrap text-xs text-ink-dim">
              {s.count} decision{s.count === 1 ? "" : "s"}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-ink-dim">
        {rollup.groundedCount} of {rollup.totalIncluded} included decisions trace to something real — not a
        generic template.
      </p>
    </div>
  );
}
