import Link from "next/link";
import type { System } from "@/lib/content/systems";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<System["status"], string> = {
  building: "BUILDING",
  shipped: "BUILT",
};

export function SystemRow({ system, index }: { system: System; index: number }) {
  return (
    <Link
      href={`/systems/${system.slug}`}
      className={cn(
        "group flex items-start gap-5 border-b border-border px-6 py-6 transition-colors hover:bg-surface lg:px-12",
        system.flagship && "bg-surface/60"
      )}
    >
      <span className="pt-0.5 font-mono text-sm text-ink-dim">{String(index + 1).padStart(2, "0")}</span>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-medium text-ink group-hover:text-accent transition-colors">
            {system.name}
          </h2>
          {system.flagship && (
            <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] tracking-wide text-accent">
              FLAGSHIP
            </span>
          )}
        </div>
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
