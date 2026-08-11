"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { directory } from "@/lib/content/routes";
import { useUIStore } from "@/lib/state/uiStore";
import { useThemeStore, type ThemeMode } from "@/lib/state/themeStore";
import { BuildSomethingCTA } from "@/components/shared/BuildSomethingCTA";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: "dark", label: "DARK" },
  { mode: "light", label: "LIGHT" },
  { mode: "system", label: "SYSTEM" },
];

export function MobileNav() {
  const pathname = usePathname();
  const { mobileNavOpen, setMobileNavOpen } = useUIStore();
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  return (
    <>
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] bg-black/60 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 w-full rounded-t-lg border-t border-border-strong bg-surface px-5 pb-24 pt-5"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border-strong" />

              <div
                role="radiogroup"
                aria-label="Theme"
                className="mb-4 flex items-center gap-1 rounded-md border border-border-strong p-1 font-mono text-xs text-ink-dim"
              >
                {THEME_OPTIONS.map((opt) => {
                  const active = themeMode === opt.mode;
                  return (
                    <button
                      key={opt.mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setThemeMode(opt.mode)}
                      className={cn(
                        "flex-1 rounded px-2 py-2.5 transition-colors",
                        active ? "bg-accent-soft text-accent" : "text-ink-dim"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <nav aria-label="Directory" className="flex flex-col divide-y divide-border">
                {directory.map((entry) => {
                  const active = pathname === entry.path;
                  return (
                    <Link
                      key={entry.slug}
                      href={entry.path}
                      onClick={() => setMobileNavOpen(false)}
                      className="flex items-center justify-between py-3.5"
                    >
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className={cn("text-sm", active ? "text-accent" : "text-ink")}>
                            {entry.label}
                          </span>
                          <span className="text-xs text-ink-dim">· {entry.plainLabel}</span>
                        </div>
                        <p className="text-xs text-ink-muted">{entry.description}</p>
                      </div>
                      <span className="font-mono text-xs text-ink-dim">{entry.path}</span>
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-border bg-bg/95 px-3 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open directory"
          className="rounded-md border border-border-strong px-3.5 py-3 font-mono text-xs text-ink-dim"
        >
          ~/
        </button>
        <BuildSomethingCTA variant="pinned" className="flex-1" />
      </div>
    </>
  );
}
