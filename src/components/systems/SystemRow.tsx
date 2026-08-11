import Link from "next/link";
import type { System } from "@/lib/content/systems";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<System["status"], string> = {
  building: "BUILDING",
  shipped: "BUILT",
};

/**
 * The flagship gets materially more visual weight here, not just a badge —
 * larger name, its actual problem statement inline, and what I built —
 * because "don't give every project equal weight" means the layout has to
 * carry that, not just a pill (brief: "Make NightShift unmistakably the
 * flagship project").
 */
export function SystemRow({ system, index }: { system: System; index: number }) {
  if (system.flagship) {
    return (
      <Link
        href={`/systems/${system.slug}`}
        className="group block border-b border-border bg-surface/60 px-6 py-8 transition-colors hover:bg-surface lg:px-12 lg:py-10"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-accent/40 px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-accent">
            FLAGSHIP
          </span>
          <span className="font-mono text-xs tracking-wide text-ink-dim">{system.category}</span>
          <span
            className={cn(
              "whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-wide",
              system.status === "shipped"
                ? "border-accent/40 text-accent"
                : "border-border-strong text-ink-muted"
            )}
          >
            STATUS: {STATUS_LABEL[system.status]}
          </span>
        </div>
        <h2 className="mt-3 text-2xl font-medium text-ink transition-colors group-hover:text-accent lg:text-3xl">
          {system.name}
        </h2>
        <p className="mt-1.5 max-w-2xl text-base text-ink-muted">{system.oneLiner}</p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-dim">{system.problem}</p>
        <p className="mt-3 text-sm text-accent">What I built and how it works →</p>
      </Link>
    );
  }

  return (
    <Link
      href={`/systems/${system.slug}`}
      className="group flex items-start gap-5 border-b border-border px-6 py-6 transition-colors hover:bg-surface lg:px-12"
    >
      <span className="pt-0.5 font-mono text-sm text-ink-dim">{String(index + 1).padStart(2, "0")}</span>
      <div className="flex-1">
        <h2 className="text-lg font-medium text-ink group-hover:text-accent transition-colors">
          {system.name}
        </h2>
        <p className="mt-1 font-mono text-xs tracking-wide text-ink-dim">{system.category}</p>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">{system.oneLiner}</p>
      </div>
      <span
        className={cn(
          "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-wide",
          system.status === "shipped"
            ? "border-accent/40 text-accent"
            : "border-border-strong text-ink-muted"
        )}
      >
        STATUS: {STATUS_LABEL[system.status]}
      </span>
    </Link>
  );
}
