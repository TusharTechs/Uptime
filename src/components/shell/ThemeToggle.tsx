"use client";

import { useThemeStore, type ThemeMode } from "@/lib/state/themeStore";
import { cn } from "@/lib/utils";

const OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: "dark", label: "DARK" },
  { mode: "light", label: "LIGHT" },
  { mode: "system", label: "SYSTEM" },
];

/** A three-way segmented control, not a single sun/moon icon — the point is
 *  that "system" is a real, visible third state (it follows the OS), not a
 *  hidden default. Kept as text, matching the site's typographic identity
 *  rather than introducing decorative icon glyphs. */
export function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="hidden items-center gap-0.5 rounded border border-border-strong p-0.5 font-mono text-[10px] tracking-wide text-ink-dim sm:inline-flex"
    >
      {OPTIONS.map((opt) => {
        const active = mode === opt.mode;
        return (
          <button
            key={opt.mode}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setMode(opt.mode)}
            className={cn(
              "rounded-sm px-1.5 py-1 transition-colors",
              active ? "bg-accent-soft text-accent" : "hover:text-ink-muted"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
