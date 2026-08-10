import Link from "next/link";
import type { LabExperiment } from "@/lib/content/lab";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<LabExperiment["status"], string> = {
  online: "ONLINE",
  "requires-camera": "REQUIRES CAMERA",
};

export function LabExperimentRow({ experiment }: { experiment: LabExperiment }) {
  return (
    <Link
      href={`/lab/${experiment.slug}`}
      className="group flex items-start gap-5 border-b border-border px-6 py-6 transition-colors hover:bg-surface lg:px-12"
    >
      <span className="pt-0.5 font-mono text-sm text-ink-dim">{experiment.number}</span>
      <div className="flex-1">
        <h2 className="text-lg font-medium text-ink transition-colors group-hover:text-accent">
          {experiment.name}
        </h2>
        <p className="mt-1 font-mono text-xs tracking-wide text-ink-dim">{experiment.category}</p>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">{experiment.tagline}</p>
      </div>
      <span
        className={cn(
          "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-wide",
          experiment.status === "online"
            ? "border-accent/40 text-accent"
            : "border-border-strong text-ink-muted"
        )}
      >
        {STATUS_LABEL[experiment.status]}
      </span>
    </Link>
  );
}
