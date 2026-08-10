"use client";

import { create } from "zustand";

const VISITED_KEY = "ta_visited";

/**
 * Cross-visit visitor state. V1 only needs the boot-skip flag; `exploredPaths`
 * is wired up in Phase 2 (homepage) and is what a future Lab-unlock mechanic
 * would read from — the store shape exists now so that addition doesn't
 * require touching the shell again later. Persistence is plain localStorage:
 * synchronous, no hydration race, and this is low-stakes, anonymous data.
 */
const LAST_BUILD_KEY = "ta_last_build";

interface SessionState {
  isReturningVisitor: boolean;
  hydrated: boolean;
  exploredPaths: string[];
  /** The raw problem text this browser last generated an Engine build for —
   *  lets a resumed `/engine?b=...` link tell "welcome back, here's what you
   *  left" apart from "someone shared a build with you" (Blueprint §17). */
  lastBuildRaw: string | null;
  hydrate: () => void;
  markVisited: () => void;
  markExplored: (path: string) => void;
  setLastBuildRaw: (raw: string) => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  isReturningVisitor: false,
  hydrated: false,
  exploredPaths: [],
  lastBuildRaw: null,

  hydrate: () => {
    if (get().hydrated || typeof window === "undefined") return;
    const visited = window.localStorage.getItem(VISITED_KEY) === "1";
    const explored = JSON.parse(
      window.localStorage.getItem("ta_explored") ?? "[]"
    ) as string[];
    const lastBuildRaw = window.localStorage.getItem(LAST_BUILD_KEY);
    set({ isReturningVisitor: visited, exploredPaths: explored, lastBuildRaw, hydrated: true });
  },

  setLastBuildRaw: (raw: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LAST_BUILD_KEY, raw);
    }
    set({ lastBuildRaw: raw });
  },

  markVisited: () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VISITED_KEY, "1");
    }
    set({ isReturningVisitor: true });
  },

  markExplored: (path: string) => {
    const next = Array.from(new Set([...get().exploredPaths, path]));
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ta_explored", JSON.stringify(next));
    }
    set({ exploredPaths: next });
  },
}));
