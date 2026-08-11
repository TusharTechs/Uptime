import { findEntryByPath } from "@/lib/content/routes";

interface PageHeaderProps {
  path: string;
  title: string;
  description: string;
}

/**
 * Shared header shape for every module page — keeps the frame consistent
 * (Blueprint §7). Also renders the plain-language gloss for this route (from
 * the single directory source of truth) as a small badge next to the title,
 * so "Engine" reads as "Engine — Interactive Demo" without a call-site change.
 */
export function PageHeader({ path, title, description }: PageHeaderProps) {
  const entry = findEntryByPath(path);

  return (
    <div className="border-b border-border px-6 py-12 lg:px-12 lg:py-16">
      <p className="mb-3 font-mono text-xs tracking-wide text-accent">{path}</p>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-medium text-ink lg:text-3xl">{title}</h1>
        {entry && (
          <span className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-muted">
            {entry.plainLabel.toUpperCase()}
          </span>
        )}
      </div>
      <p className="max-w-xl leading-relaxed text-ink-muted">{description}</p>
    </div>
  );
}
