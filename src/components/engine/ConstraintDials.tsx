"use client";

import { useEngineStore } from "@/lib/state/engineStore";
import { generateArchitecture } from "@/lib/engine/rules";
import type { Constraints, RiskTolerance, Scale, TeamSize, Timeline } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

const SCALE_OPTIONS: Array<{ value: Scale; label: string }> = [
  { value: "1k", label: "1K Users" },
  { value: "100k", label: "100K+ Users" },
];
const TIMELINE_OPTIONS: Array<{ value: Timeline; label: string }> = [
  { value: "prototype", label: "Prototype" },
  { value: "production", label: "Production" },
];
const TEAM_OPTIONS: Array<{ value: TeamSize; label: string }> = [
  { value: "solo", label: "Solo" },
  { value: "team", label: "Team" },
];
const RISK_OPTIONS: Array<{ value: RiskTolerance; label: string }> = [
  { value: "move-fast", label: "Move Fast" },
  { value: "careful", label: "Careful" },
];

function DialGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 font-mono text-[10px] tracking-wide text-ink-dim">{label}</p>
      <div className="flex gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={value === o.value}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11px] transition-colors",
              value === o.value
                ? "border-accent text-accent"
                : "border-border-strong text-ink-muted hover:border-ink-dim hover:text-ink"
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Reshapes the same build under different real-world pressure by appending
 * the next version instead of overwriting — changing your mind about scale
 * evolves the architecture (v1 → v2), it doesn't erase what came before
 * (Phase 4 brief, Priority 1). The point is showing that scoping judgment
 * changes an architecture, not offering a longer menu of tech choices.
 */
export function ConstraintDials() {
  const result = useEngineStore((s) => s.result);
  const addVersion = useEngineStore((s) => s.addVersion);

  if (!result || result.requirement.product === "portfolio-meta") return null;

  const constraints = result.requirement.constraints;

  const update = (next: Constraints) => {
    if (
      next.timeline === constraints.timeline &&
      next.teamSize === constraints.teamSize &&
      next.risk === constraints.risk &&
      next.scale === constraints.scale
    ) {
      return;
    }
    const nextRequirement = { ...result.requirement, constraints: next };
    const nextResult = generateArchitecture(nextRequirement, result.nodes);
    addVersion(nextResult);
  };

  return (
    <div className="flex flex-wrap gap-x-8 gap-y-4 border-t border-border px-6 py-6 lg:px-12">
      <DialGroup
        label="SCALE"
        options={SCALE_OPTIONS}
        value={constraints.scale}
        onChange={(scale) => update({ ...constraints, scale })}
      />
      <DialGroup
        label="TIMELINE"
        options={TIMELINE_OPTIONS}
        value={constraints.timeline}
        onChange={(timeline) => update({ ...constraints, timeline })}
      />
      <DialGroup
        label="TEAM"
        options={TEAM_OPTIONS}
        value={constraints.teamSize}
        onChange={(teamSize) => update({ ...constraints, teamSize })}
      />
      <DialGroup
        label="RISK TOLERANCE"
        options={RISK_OPTIONS}
        value={constraints.risk}
        onChange={(risk) => update({ ...constraints, risk })}
      />
    </div>
  );
}
