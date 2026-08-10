"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEngineStore } from "@/lib/state/engineStore";
import { useSessionStore } from "@/lib/state/sessionStore";
import { useStagedReveal } from "@/lib/hooks/useStagedReveal";
import { useEngineKeyboard } from "@/lib/hooks/useEngineKeyboard";
import type { ArchitectureResult } from "@/lib/engine/types";
import { hasRealChanges } from "@/lib/engine/diff";
import { decodeBuild, BUILD_PARAM } from "@/lib/engine/buildLink";
import { parseRequirement } from "@/lib/engine/parse";
import { generateArchitecture } from "@/lib/engine/rules";
import { EngineForm } from "./EngineForm";
import { ParseReadout } from "./ParseReadout";
import { ArchitectureList } from "./ArchitectureList";
import { ChallengePanel } from "./ChallengePanel";
import { ConstraintDials } from "./ConstraintDials";
import { VersionTabs } from "./VersionTabs";
import { CredibilityRollup } from "./CredibilityRollup";
import { BuildReceipt } from "./BuildReceipt";

function GeneratedArchitecture({
  result,
  versionIndex,
  totalVersions,
}: {
  result: ArchitectureResult;
  versionIndex: number;
  totalVersions: number;
}) {
  const revealed = useStagedReveal(result.nodes.length, 500, 300);
  const isComplete = revealed >= result.nodes.length;
  const showDiff = hasRealChanges(result.diff);
  const isSelfReference = result.requirement.product === "portfolio-meta";
  const diffLabel =
    !isSelfReference && totalVersions > 1
      ? `Compared to v${versionIndex}`
      : result.diffBaselineLabel
        ? `Compared against ${result.diffBaselineLabel}`
        : null;

  return (
    <div>
      <VersionTabs />
      <ParseReadout requirement={result.requirement} />
      <div className="px-6 lg:px-12">
        {showDiff && diffLabel && (
          <p className="mb-3 font-mono text-[11px] tracking-wide text-ink-dim">{diffLabel}</p>
        )}
        <ArchitectureList nodes={result.nodes} revealedCount={revealed} diff={result.diff} />
      </div>

      {isComplete && (
        <>
          {result.advisory && (
            <div className="mx-6 mt-8 max-w-xl rounded-md border border-dashed border-border-strong px-5 py-4 lg:mx-12">
              <p className="text-sm text-ink-muted">{result.advisory}</p>
            </div>
          )}

          <CredibilityRollup result={result} />

          {!isSelfReference && <ConstraintDials />}

          <div className="flex flex-wrap items-center gap-4 px-6 pb-2 pt-8 lg:px-12">
            <Link
              href="/channel"
              className="rounded-md bg-accent px-5 py-3 font-mono text-xs font-semibold tracking-wide text-bg transition-colors hover:bg-accent/90"
            >
              TALK THIS THROUGH →
            </Link>
            <span className="font-mono text-xs text-ink-dim">
              takes what you just built straight into /channel
            </span>
          </div>

          <BuildReceipt result={result} />

          <p className="px-6 pt-6 font-mono text-[11px] tracking-wide text-ink-dim lg:px-12">
            KEYBOARD — ↑↓ move between nodes · C challenge this · ⌘/Ctrl+Enter submit
          </p>

          <ChallengePanel result={result} />
        </>
      )}
    </div>
  );
}

export function EngineExperience() {
  const versions = useEngineStore((s) => s.versions);
  const activeVersion = useEngineStore((s) => s.activeVersion);
  const generation = useEngineStore((s) => s.generation);
  const startBuild = useEngineStore((s) => s.startBuild);
  const lastBuildRaw = useSessionStore((s) => s.lastBuildRaw);
  const setLastBuildRaw = useSessionStore((s) => s.setLastBuildRaw);
  const searchParams = useSearchParams();
  const containerRef = useRef<HTMLDivElement>(null);
  const resumedRef = useRef(false);
  const [resumeBanner, setResumeBanner] = useState<{ kind: "own" | "shared"; raw: string } | null>(null);

  useEngineKeyboard(containerRef);

  const activeResult = versions[activeVersion] ?? null;

  // Resuming a build from a shareable `/engine?b=...` link (Priority 1: a
  // build should be resumable/shareable where technically sensible). Runs
  // once — the link only ever needs to carry the input, since generation is
  // a deterministic function of it. Always resumes as a fresh v1: the link
  // encodes the build's inputs, not its full version history.
  useEffect(() => {
    if (resumedRef.current) return;
    resumedRef.current = true;
    const param = searchParams.get(BUILD_PARAM);
    if (!param) return;
    const seed = decodeBuild(param);
    if (!seed) return;
    const t = setTimeout(() => {
      const isOwn = lastBuildRaw === seed.raw;
      const requirement = parseRequirement(seed.raw, undefined, seed.constraints);
      startBuild(generateArchitecture(requirement));
      setLastBuildRaw(seed.raw);
      setResumeBanner({ kind: isOwn ? "own" : "shared", raw: seed.raw });
    }, 0);
    return () => clearTimeout(t);
    // `resumedRef` gates this to a single real run — the dependency array
    // still lists everything read inside so re-renders can't go stale.
  }, [searchParams, lastBuildRaw, startBuild, setLastBuildRaw]);

  return (
    <div ref={containerRef}>
      {resumeBanner && (
        <div className="mx-6 mt-6 max-w-xl rounded-md border border-dashed border-accent/30 bg-surface px-5 py-3.5 lg:mx-12">
          <p className="text-sm leading-relaxed text-ink-muted">
            {resumeBanner.kind === "own" ? (
              <>
                Welcome back — picking up the build for{" "}
                <span className="text-ink">&ldquo;{resumeBanner.raw}&rdquo;</span>.
              </>
            ) : (
              <>
                Opening a build someone shared — <span className="text-ink">&ldquo;{resumeBanner.raw}&rdquo;</span>.
                It&rsquo;s regenerated fresh from the link, not stored anywhere.
              </>
            )}
          </p>
        </div>
      )}
      <EngineForm />
      {activeResult && (
        <GeneratedArchitecture
          key={generation}
          result={activeResult}
          versionIndex={activeVersion}
          totalVersions={versions.length}
        />
      )}
    </div>
  );
}
