"use client";

import { create } from "zustand";
import type { ArchitectureResult, ChallengeEntry } from "@/lib/engine/types";

/**
 * The current build-something session. Ephemeral by design (Blueprint §17)
 * — not persisted across visits — but shared across the Engine page and
 * /channel, since "Talk this through" hands off whatever was just built.
 *
 * `versions` is the real build history for the session: v1 is the first
 * generation for a problem, and changing a constraint dial appends v2, v3…
 * instead of overwriting — the point (Phase 4 brief, Priority 1) is that
 * changing your mind about scale or timeline doesn't destroy the earlier
 * architecture, it evolves it. `result` is kept as a plain convenience
 * mirror of `versions[activeVersion]` so existing consumers (the homepage
 * activity feed, /channel) don't need to know versions exist.
 */
interface EngineState {
  result: ArchitectureResult | null;
  versions: ArchitectureResult[];
  activeVersion: number;
  challenges: ChallengeEntry[];
  /** Bumped only when a brand-new problem is submitted (or reset) — used as
   *  a React `key` so the staged-reveal "thinking" animation plays once per
   *  build, not once per version. */
  generation: number;
  /** A new problem: replaces the whole version history with v1. */
  startBuild: (result: ArchitectureResult) => void;
  /** The same problem, reshaped by a constraint change: appends the next
   *  version and makes it active. Challenges are untouched — it's still
   *  the same design review. */
  addVersion: (result: ArchitectureResult) => void;
  setActiveVersion: (index: number) => void;
  addChallenge: (entry: ChallengeEntry) => void;
  reset: () => void;
}

export const useEngineStore = create<EngineState>((set) => ({
  result: null,
  versions: [],
  activeVersion: 0,
  challenges: [],
  generation: 0,
  startBuild: (result) =>
    set((s) => ({
      result,
      versions: [result],
      activeVersion: 0,
      challenges: [],
      generation: s.generation + 1,
    })),
  addVersion: (result) =>
    set((s) => {
      const versions = [...s.versions, result];
      return { result, versions, activeVersion: versions.length - 1 };
    }),
  setActiveVersion: (index) =>
    set((s) => ({ activeVersion: index, result: s.versions[index] ?? s.result })),
  addChallenge: (entry) => set((s) => ({ challenges: [...s.challenges, entry] })),
  reset: () =>
    set((s) => ({
      result: null,
      versions: [],
      activeVersion: 0,
      challenges: [],
      generation: s.generation + 1,
    })),
}));
