import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { history } from "@/lib/content/history";

export const metadata: Metadata = {
  title: "History",
  description: "How this system got here — GoKwik, Flash Digital Solutions, and Blu Parrot, in plain language.",
};

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        path="/history"
        title="History"
        description="How this system got here — in order, in plain language."
      />
      <div>
        {history.map((h) => (
          <div key={h.org} className="border-b border-border px-6 py-8 lg:px-12">
            <div className="flex flex-wrap items-baseline gap-3">
              <h2 className="text-lg font-medium text-ink">{h.org}</h2>
              {h.current ? (
                <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] tracking-wide text-accent">
                  CURRENT
                </span>
              ) : (
                <span className="font-mono text-xs text-ink-dim">{h.period}</span>
              )}
            </div>
            <p className="mt-1 font-mono text-xs tracking-wide text-ink-dim">{h.role}</p>
            <p className="mt-3 max-w-xl leading-relaxed text-ink-muted">{h.summary}</p>
            {h.current && (
              <p className="mt-3 text-sm text-ink-muted">
                This is what{" "}
                <Link href="/engine" className="text-accent hover:underline">/engine</Link> cites for payments and
                checkout decisions.
              </p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
