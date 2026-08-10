"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LiveClock } from "@/components/shared/LiveClock";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { useUIStore } from "@/lib/state/uiStore";
import { findEntryByPath } from "@/lib/content/routes";

export function TopBar() {
  const pathname = usePathname();
  const openCommandPalette = useUIStore((s) => s.openCommandPalette);
  const entry = findEntryByPath(pathname);

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-bg/85 px-4 backdrop-blur lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/"
          className="whitespace-nowrap font-mono text-sm font-medium tracking-wide text-ink hover:text-accent transition-colors"
        >
          TUSHAR AGRAWAL
        </Link>
        <span className="hidden truncate font-mono text-xs text-ink-dim sm:inline">
          {entry ? `~${entry.path}` : "~/"}
        </span>
      </div>

      <div className="flex items-center gap-4">
        <span className="hidden items-center gap-1.5 font-mono text-xs text-ink-dim md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-accent shadow-[0_0_6px_1px_rgba(var(--color-accent-rgb),0.6)]" />
          SYSTEM: ONLINE
        </span>
        <LiveClock />
        <ThemeToggle />
        <button
          onClick={openCommandPalette}
          className="hidden items-center gap-1.5 rounded border border-border-strong px-2.5 py-1 font-mono text-xs text-ink-dim transition-colors hover:border-accent/50 hover:text-ink-muted lg:inline-flex"
        >
          Jump to
          <kbd className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px]">⌘K</kbd>
        </button>
        <button
          onClick={openCommandPalette}
          aria-label="Search"
          className="rounded border border-border-strong px-2.5 py-1.5 font-mono text-xs text-ink-dim lg:hidden"
        >
          ⌘K
        </button>
      </div>
    </header>
  );
}
