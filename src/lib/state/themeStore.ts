"use client";

import { create } from "zustand";

export type ThemeMode = "dark" | "light" | "system";

const THEME_KEY = "ta_theme";
const TRANSITION_CLASS = "theme-transitioning";
const TRANSITION_MS = 200;

function systemPrefersLight(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: light)").matches;
}

function resolve(mode: ThemeMode): "dark" | "light" {
  if (mode === "system") return systemPrefersLight() ? "light" : "dark";
  return mode;
}

let transitionTimer: ReturnType<typeof setTimeout> | null = null;

/** Applies the resolved theme to the DOM, briefly flagging the transition so
 *  globals.css's cross-fade rule applies only for the moment the mode
 *  actually changes — not permanently on every element. */
function applyToDocument(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const resolved = resolve(mode);
  const changed = root.dataset.theme !== resolved;
  if (changed) {
    root.classList.add(TRANSITION_CLASS);
    if (transitionTimer) clearTimeout(transitionTimer);
    transitionTimer = setTimeout(() => root.classList.remove(TRANSITION_CLASS), TRANSITION_MS);
  }
  root.dataset.theme = resolved;
}

interface ThemeState {
  mode: ThemeMode;
  resolved: "dark" | "light";
  hydrated: boolean;
  hydrate: () => void;
  setMode: (mode: ThemeMode) => void;
}

/**
 * Theme preference. Dark is the default/primary identity (Blueprint-consistent —
 * a first-time, no-preference visitor sees dark) but a visitor's explicit choice
 * of light or system is respected and persisted in localStorage, same pattern
 * already used by sessionStore. The actual light/dark values live in
 * globals.css as two independently designed palettes, not an inversion — this
 * store only decides which one is active and keeps it in sync with the OS
 * when mode is "system".
 */
export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "dark",
  resolved: "dark",
  hydrated: false,

  hydrate: () => {
    if (get().hydrated || typeof window === "undefined") return;
    const stored = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
    const mode: ThemeMode = stored === "dark" || stored === "light" || stored === "system" ? stored : "dark";
    set({ mode, resolved: resolve(mode), hydrated: true });

    if (mode === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: light)");
      const onChange = () => {
        if (get().mode !== "system") return;
        const next = resolve("system");
        applyToDocument("system");
        set({ resolved: next });
      };
      mq.addEventListener("change", onChange);
    }
  },

  setMode: (mode) => {
    if (typeof window !== "undefined") window.localStorage.setItem(THEME_KEY, mode);
    applyToDocument(mode);
    set({ mode, resolved: resolve(mode) });
  },
}));

/** Inlined into <head> as a blocking script so the correct theme applies
 *  before first paint — without this, a light-mode or system-light visitor
 *  would see a flash of the dark palette while React hydrates. */
export const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("${THEME_KEY}");
    var mode = stored === "light" || stored === "system" ? stored : "dark";
    var resolved = mode === "system"
      ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
      : mode;
    document.documentElement.dataset.theme = resolved;
  } catch (e) {}
})();
`;
