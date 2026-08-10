"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { LabExperiment } from "@/lib/content/lab";

const SignalExperiment = dynamic(
  () => import("@/components/lab/signal/SignalExperiment").then((m) => m.SignalExperiment),
  { ssr: false, loading: () => <ExperimentSkeleton /> }
);
const FailureLabExperiment = dynamic(
  () => import("@/components/lab/failure-lab/FailureLabExperiment").then((m) => m.FailureLabExperiment),
  { ssr: false, loading: () => <ExperimentSkeleton /> }
);
const PerceptionExperiment = dynamic(
  () => import("@/components/lab/perception/PerceptionExperiment").then((m) => m.PerceptionExperiment),
  { ssr: false, loading: () => <ExperimentSkeleton /> }
);

const SURFACES: Record<string, ComponentType> = {
  "the-signal": SignalExperiment,
  "failure-lab": FailureLabExperiment,
  perception: PerceptionExperiment,
};

function ExperimentSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-[420px] w-full items-center justify-center border-y border-border bg-surface font-mono text-xs text-ink-dim"
    >
      loading experiment…
    </div>
  );
}

/**
 * Same shell for every experiment: number/name/status header, the
 * interactive surface mounted immediately (experience first), then the
 * written record (hypothesis, interaction, difficulty, learnings, skills,
 * connections) below it — read second, per the brief. The surface itself is
 * looked up by slug from a small map rather than the experiment record
 * importing its own component, so lab.ts stays pure data.
 */
export function LabExperimentShell({ experiment }: { experiment: LabExperiment }) {
  const Surface = SURFACES[experiment.slug];

  return (
    <div>
      <div className="border-b border-border px-6 py-10 lg:px-12 lg:py-12">
        <p className="mb-3 font-mono text-xs tracking-wide text-accent">/lab/{experiment.slug}</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm text-ink-dim">{experiment.number}</span>
          <h1 className="text-2xl font-medium text-ink lg:text-3xl">{experiment.name}</h1>
        </div>
        <p className="mt-2 font-mono text-xs tracking-wide text-ink-dim">{experiment.category}</p>
        <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink-muted">{experiment.tagline}</p>
      </div>

      {Surface ? <Surface /> : <ExperimentSkeleton />}

      <div className="grid gap-10 border-t border-border px-6 py-10 lg:grid-cols-2 lg:px-12 lg:py-14">
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">HYPOTHESIS</h2>
          <p className="max-w-md leading-relaxed text-ink">{experiment.hypothesis}</p>
        </section>
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">HOW TO OPERATE IT</h2>
          <p className="max-w-md leading-relaxed text-ink">{experiment.interaction}</p>
        </section>
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">WHAT WAS DIFFICULT</h2>
          <p className="max-w-md leading-relaxed text-ink-muted">{experiment.difficulty}</p>
        </section>
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">WHAT IT TAUGHT ME</h2>
          <p className="max-w-md leading-relaxed text-ink-muted">{experiment.learnings}</p>
        </section>
      </div>

      <div className="flex flex-wrap gap-8 border-t border-border px-6 py-10 lg:px-12">
        <div>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">TECHNOLOGY</h2>
          <ul className="flex flex-wrap gap-2">
            {experiment.technology.map((t) => (
              <li key={t} className="rounded-full border border-border-strong px-3 py-1 text-xs text-ink-muted">
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">REAL SKILLS THIS DRAWS ON</h2>
          <ul className="flex flex-wrap gap-2">
            {experiment.skills.map((s) => (
              <li key={s} className="rounded-full border border-border-strong px-3 py-1 text-xs text-ink-muted">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {experiment.connections && experiment.connections.length > 0 && (
        <div className="border-t border-border px-6 py-6 lg:px-12">
          <ul className="space-y-1">
            {experiment.connections.map((c) => (
              <li key={c.href}>
                <Link href={c.href} className="text-sm text-accent hover:underline">
                  → {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t border-border px-6 py-8 lg:px-12">
        <Link href="/lab" className="font-mono text-xs text-ink-dim hover:text-accent">
          ← back to /lab
        </Link>
      </div>
    </div>
  );
}
