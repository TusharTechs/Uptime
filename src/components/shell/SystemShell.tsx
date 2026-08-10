"use client";

import { BootSequence } from "./BootSequence";
import { TopBar } from "./TopBar";
import { DirectoryRail } from "./DirectoryRail";
import { MobileNav } from "./MobileNav";
import { CommandPalette } from "./CommandPalette";
import { PanelTransition } from "./PanelTransition";
import { ActivityLogger } from "./ActivityLogger";

/**
 * The one composition every route renders through. No panel-specific logic
 * belongs here, and no shell logic belongs in a panel (Blueprint §15) — that
 * boundary is what keeps adding a new route a content change, not a shell
 * change.
 */
export function SystemShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:text-bg"
      >
        Skip to content
      </a>
      <ActivityLogger />
      <BootSequence />
      <TopBar />
      <div className="flex">
        <DirectoryRail />
        <main
          id="main-content"
          className="min-h-[calc(100vh-3.5rem)] flex-1 pb-24 lg:pb-0"
        >
          <PanelTransition>{children}</PanelTransition>
        </main>
      </div>
      <MobileNav />
      <CommandPalette />
    </div>
  );
}
