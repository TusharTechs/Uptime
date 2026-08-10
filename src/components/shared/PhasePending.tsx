/** Honest in-progress marker for modules not yet built out — removed as each phase lands. */
export function PhasePending({ phase, note }: { phase: string; note: string }) {
  return (
    <div className="mx-6 mt-8 max-w-xl rounded-md border border-dashed border-border-strong px-5 py-4 lg:mx-12">
      <p className="font-mono text-[11px] tracking-wide text-ink-dim">{phase}</p>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
    </div>
  );
}
