import Link from "next/link";
import { directory } from "@/lib/content/routes";

/** Mobile/tablet equivalent of the rail's list, shown inline on the home screen only. */
export function DirectoryPreview() {
  return (
    <nav aria-label="Directory" className="flex flex-col divide-y divide-border border-y border-border lg:hidden">
      {directory.map((entry) => (
        <Link
          key={entry.slug}
          href={entry.path}
          className="flex items-center justify-between py-3.5"
        >
          <div>
            <span className="text-sm text-ink">{entry.label}</span>
            <p className="text-xs text-ink-muted">{entry.description}</p>
          </div>
          <span className="font-mono text-xs text-ink-dim">{entry.path}</span>
        </Link>
      ))}
    </nav>
  );
}
