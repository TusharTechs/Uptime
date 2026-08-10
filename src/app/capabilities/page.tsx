import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { capabilities } from "@/lib/content/capabilities";
import { getSystem } from "@/lib/content/systems";

export const metadata: Metadata = {
  title: "Capabilities",
  description:
    "What this system can actually do, grouped by domain — full-stack, AI, e-commerce, automation, and data/ML — each one traceable to real, checkable proof.",
};

export default function CapabilitiesPage() {
  return (
    <>
      <PageHeader
        path="/capabilities"
        title="Capabilities"
        description="Grouped by what each domain actually enables — each one traceable to real, checkable proof, not a logo row."
      />
      <p className="border-b border-border px-6 py-4 text-sm text-ink-muted lg:px-12">
        See these actually get used, not just listed — describe a problem at{" "}
        <Link href="/engine" className="text-accent hover:underline">/engine</Link> and this same evidence is what
        it cites.
      </p>
      <div>
        {capabilities.map((c) => (
          <div key={c.slug} className="border-b border-border px-6 py-8 lg:px-12">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-medium text-ink">{c.label}</h2>
              <span className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-dim">
                {c.honestLevel.toUpperCase()}
              </span>
            </div>
            <p className="mt-2 max-w-lg text-sm text-ink-muted">{c.summary}</p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {c.technologies.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-ink-dim"
                >
                  {t}
                </span>
              ))}
            </div>

            {(c.evidenceSlugs.length > 0 || c.evidenceNote) && (
              <div className="mt-4">
                <p className="mb-1 font-mono text-[11px] tracking-wide text-ink-dim">EVIDENCE</p>
                <ul className="space-y-1">
                  {c.evidenceSlugs.map((slug) => {
                    const s = getSystem(slug);
                    if (!s) return null;
                    return (
                      <li key={slug} className="text-sm">
                        <Link href={`/systems/${slug}`} className="text-accent hover:underline">
                          → {s.name}
                        </Link>
                      </li>
                    );
                  })}
                  {c.evidenceNote && (
                    <li className="text-sm text-ink-muted">→ {c.evidenceNote}</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
