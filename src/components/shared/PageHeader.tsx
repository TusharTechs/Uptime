interface PageHeaderProps {
  path: string;
  title: string;
  description: string;
}

/** Shared header shape for every module page — keeps the frame consistent (Blueprint §7). */
export function PageHeader({ path, title, description }: PageHeaderProps) {
  return (
    <div className="border-b border-border px-6 py-12 lg:px-12 lg:py-16">
      <p className="mb-3 font-mono text-xs tracking-wide text-accent">{path}</p>
      <h1 className="mb-3 text-2xl font-medium text-ink lg:text-3xl">{title}</h1>
      <p className="max-w-xl leading-relaxed text-ink-muted">{description}</p>
    </div>
  );
}
