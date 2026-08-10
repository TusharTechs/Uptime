"use client";

import { useEffect, useState } from "react";
import { PRODUCT_CHIPS } from "@/lib/content/engineChips";
import { PRODUCT_LABELS } from "@/lib/content/productLabels";
import type { ProductType, Requirement } from "@/lib/engine/types";
import { parseRequirement } from "@/lib/engine/parse";
import { generateArchitecture } from "@/lib/engine/rules";
import { useEngineStore } from "@/lib/state/engineStore";
import { useSessionStore } from "@/lib/state/sessionStore";
import { cn } from "@/lib/utils";

export function EngineForm() {
  const [text, setText] = useState("");
  const [chip, setChip] = useState<ProductType | undefined>(undefined);
  const [livePreview, setLivePreview] = useState<Requirement | null>(null);
  const [pendingSelfReference, setPendingSelfReference] = useState<Requirement | null>(null);
  const startBuild = useEngineStore((s) => s.startBuild);
  const hasResult = useEngineStore((s) => s.result !== null);
  const reset = useEngineStore((s) => s.reset);
  const setLastBuildRaw = useSessionStore((s) => s.setLastBuildRaw);

  // Live parse preview: the actual deterministic parser, run early and
  // shown before submit — not a fake "AI thinking" animation, the real
  // Layer 1 logic just made visible a moment sooner (Phase 3, item #3).
  useEffect(() => {
    if (hasResult || pendingSelfReference || text.trim().length < 4) {
      const t = setTimeout(() => setLivePreview(null), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setLivePreview(parseRequirement(text, chip));
    }, 250);
    return () => clearTimeout(t);
  }, [text, chip, hasResult, pendingSelfReference]);

  const runBuild = (requirement: Requirement) => {
    startBuild(generateArchitecture(requirement));
    setLastBuildRaw(requirement.raw);
  };

  const submit = (chipOverride?: ProductType) => {
    const activeChip = chipOverride ?? chip;
    const raw =
      text.trim() || (activeChip ? PRODUCT_CHIPS.find((c) => c.type === activeChip)?.label ?? "" : "");
    if (!raw) return;
    const requirement = parseRequirement(raw, activeChip);
    // A request shaped like "design this site" gets an explicit checkpoint
    // rather than an instant reveal (Phase 4, Priority 1 #4) — the visitor
    // opts into the comparison instead of Engine assuming that's what they
    // wanted from a possibly-ambiguous sentence.
    if (requirement.product === "portfolio-meta" && !chipOverride) {
      setPendingSelfReference(requirement);
      return;
    }
    runBuild(requirement);
  };

  if (pendingSelfReference) {
    return (
      <div className="border-b border-border px-6 py-10 lg:px-12 lg:py-14">
        <div className="max-w-lg rounded-md border border-dashed border-accent/40 bg-surface px-5 py-4">
          <p className="mb-1.5 font-mono text-xs tracking-wide text-accent">SYSTEM REFERENCE DETECTED</p>
          <p className="text-sm leading-relaxed text-ink-muted">
            &ldquo;{pendingSelfReference.raw}&rdquo; reads like a description of the site you&rsquo;re on right
            now.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              onClick={() => {
                runBuild(pendingSelfReference);
                setPendingSelfReference(null);
              }}
              className="rounded-md bg-accent px-4 py-2 font-mono text-xs font-semibold tracking-wide text-bg transition-colors hover:bg-accent/90"
            >
              [COMPARE WITH THIS SYSTEM]
            </button>
            <button
              onClick={() => {
                runBuild(parseRequirement(pendingSelfReference.raw, "website"));
                setPendingSelfReference(null);
              }}
              className="font-mono text-xs text-ink-dim transition-colors hover:text-ink"
            >
              no — generate a generic answer
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-border px-6 py-10 lg:px-12 lg:py-14">
      {!hasResult ? (
        <>
          <p className="mb-4 max-w-xl text-ink-muted">
            Describe what you&rsquo;re trying to build — a product, a feature, a vague idea.
            The more specific, the more useful this is.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              id="engine-problem-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. an AI SaaS for Shopify merchants to reduce RTO"
              className="w-full flex-1 rounded-md border border-border-strong bg-surface px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-dim focus:border-accent/60"
            />
            <button
              type="submit"
              className="whitespace-nowrap rounded-md bg-accent px-5 py-3 font-mono text-xs font-semibold tracking-wide text-bg transition-colors hover:bg-accent/90"
            >
              SUBMIT →
            </button>
          </form>
          {livePreview && (
            <p className="mt-3 font-mono text-[11px] tracking-wide text-ink-dim">
              DETECTED — {PRODUCT_LABELS[livePreview.product]} · {livePreview.domain} · AI:{" "}
              {livePreview.needsAI ? "yes" : "no"}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {PRODUCT_CHIPS.map((c) => (
              <button
                key={c.type}
                onClick={() => {
                  setChip(c.type);
                  if (!text.trim()) submit(c.type);
                }}
                className={cn(
                  "rounded-full border px-3 py-1.5 font-mono text-xs transition-colors",
                  chip === c.type
                    ? "border-accent text-accent"
                    : "border-border-strong text-ink-muted hover:border-ink-dim hover:text-ink"
                )}
              >
                {c.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button
          onClick={() => {
            reset();
            setText("");
            setChip(undefined);
          }}
          className="font-mono text-xs text-ink-dim transition-colors hover:text-accent"
        >
          ← give it a different problem
        </button>
      )}
    </div>
  );
}
