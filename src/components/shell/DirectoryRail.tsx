"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { directory } from "@/lib/content/routes";
import { BuildSomethingCTA } from "@/components/shared/BuildSomethingCTA";
import { cn } from "@/lib/utils";

/**
 * Desktop-only directory (see MobileNav for the small-screen equivalent).
 * Deliberately typographic, not a card grid or an icon nav (Blueprint §9).
 *
 * The system name (`label`) stays the primary visual identity, but its plain
 * gloss (`plainLabel`) is always on-screen next to it — comprehension can't
 * depend on a visitor hovering first. The longer `description` still expands
 * on hover, as a bonus, not a requirement.
 */
export function DirectoryRail() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col justify-between border-r border-border px-5 py-8 lg:flex">
      <nav aria-label="Directory" className="flex flex-col gap-1">
        {directory.map((entry) => {
          const active = pathname === entry.path || pathname.startsWith(`${entry.path}/`);
          return (
            <Link
              key={entry.slug}
              href={entry.path}
              className={cn(
                "group border-l-2 py-2 pl-3 transition-colors",
                active ? "border-accent" : "border-transparent hover:border-border-strong"
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className={cn("text-sm", active ? "text-accent" : "text-ink")}>
                  {entry.label}
                </span>
                <span className="font-mono text-[10px] text-ink-dim/80">{entry.path}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="text-xs text-ink-muted">{entry.plainLabel}</span>
                {entry.status === "dormant" && (
                  <span className="font-mono text-[10px] text-ink-dim/70">· dormant</span>
                )}
              </div>
              <p
                className={cn(
                  "max-h-0 overflow-hidden text-xs leading-relaxed text-ink-dim opacity-0 transition-all duration-200",
                  "group-hover:max-h-12 group-hover:opacity-100 group-hover:mt-1"
                )}
              >
                {entry.description}
              </p>
            </Link>
          );
        })}
      </nav>

      <BuildSomethingCTA variant="pinned" />
    </aside>
  );
}
