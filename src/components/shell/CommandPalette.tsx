"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useUIStore } from "@/lib/state/uiStore";
import { directory } from "@/lib/content/routes";

/**
 * Pure navigation for now — a power-user accelerant, never a requirement
 * (Blueprint §5, §11: the rail and on-screen CTAs are always sufficient on
 * their own). Phase 3 is where typing a real problem here can hand off
 * straight into the Engine; that hook is intentionally not built yet.
 */
export function CommandPalette() {
  const { commandPaletteOpen, closeCommandPalette, toggleCommandPalette } = useUIStore();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette();
      } else if (e.key === "Escape") {
        closeCommandPalette();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleCommandPalette, closeCommandPalette]);

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/60 px-4 pt-[15vh] backdrop-blur-sm"
          onClick={closeCommandPalette}
        >
          {/* Keyed remount on open gives fresh query/selection state for free — no
              reset-on-open effect needed. */}
          <PaletteContent key="open" onClose={closeCommandPalette} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PaletteContent({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter(
      (entry) =>
        entry.label.toLowerCase().includes(q) ||
        entry.path.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
    );
  }, [query]);

  const go = (path: string) => {
    onClose();
    router.push(path);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-lg overflow-hidden rounded-lg border border-border-strong bg-surface shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="Jump to"
    >
      <input
        autoFocus
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIndex((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIndex((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter" && results[activeIndex]) {
            go(results[activeIndex].path);
          }
        }}
        placeholder="Jump to a part of the system…"
        className="w-full border-b border-border bg-transparent px-4 py-3.5 text-sm text-ink outline-none placeholder:text-ink-dim"
      />
      <ul className="max-h-72 overflow-y-auto py-1.5">
        {results.length === 0 && (
          <li className="px-4 py-3 font-mono text-xs text-ink-dim">No matches.</li>
        )}
        {results.map((entry, i) => (
          <li key={entry.slug}>
            <button
              onClick={() => go(entry.path)}
              onMouseEnter={() => setActiveIndex(i)}
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors ${
                i === activeIndex ? "bg-surface-2" : ""
              }`}
            >
              <span className="flex items-baseline gap-1.5">
                <span className="text-sm text-ink">{entry.label}</span>
                <span className="text-xs text-ink-dim">· {entry.plainLabel}</span>
              </span>
              <span className="font-mono text-xs text-ink-dim">{entry.path}</span>
            </button>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}
