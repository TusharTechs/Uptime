"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { directory } from "@/lib/content/routes";
import { BuildSomethingCTA } from "@/components/shared/BuildSomethingCTA";
import { cn } from "@/lib/utils";

/**
 * Desktop-only directory (see MobileNav for the small-screen equivalent).
 * Deliberately typographic, not a card grid or an icon nav (Blueprint §9).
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
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "font-mono text-xs",
                    active ? "text-accent" : "text-ink-dim"
                  )}
                >
                  {entry.path}
                </span>
                {entry.status === "dormant" && (
                  <span className="font-mono text-[10px] text-ink-dim/70">· dormant</span>
                )}
              </div>
              <p
                className={cn(
                  "mt-0.5 max-h-0 overflow-hidden text-xs leading-relaxed text-ink-muted opacity-0 transition-all duration-200",
                  "group-hover:max-h-8 group-hover:opacity-100"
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
