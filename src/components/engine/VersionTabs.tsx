"use client";

import { useEngineStore } from "@/lib/state/engineStore";
import { cn } from "@/lib/utils";

/**
 * The visible build history (Phase 4, Priority 1): changing a constraint
 * evolves the architecture into a new version instead of destroying the
 * one before it. Only appears once there's more than one version to move
 * between — a single build has nothing to navigate.
 */
export function VersionTabs() {
  const versions = useEngineStore((s) => s.versions);
  const activeVersion = useEngineStore((s) => s.activeVersion);
  const setActiveVersion = useEngineStore((s) => s.setActiveVersion);

  if (versions.length < 2) return null;

  return (
    <div
      role="tablist"
      aria-label="Build versions"
      className="flex flex-wrap items-center gap-1.5 border-b border-border px-6 py-3 lg:px-12"
    >
      {versions.map((_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          aria-selected={i === activeVersion}
          onClick={() => setActiveVersion(i)}
          className={cn(
            "rounded-full border px-3 py-1 font-mono text-[11px] tracking-wide transition-colors",
            i === activeVersion
              ? "border-accent text-accent"
              : "border-border-strong text-ink-dim hover:border-ink-dim hover:text-ink-muted"
          )}
        >
          v{i + 1}
        </button>
      ))}
    </div>
  );
}
