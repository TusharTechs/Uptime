import type { Metadata } from "next";
import { LabExperimentRow } from "@/components/lab/LabExperimentRow";
import { labExperiments } from "@/lib/content/lab";

export const metadata: Metadata = {
  title: "Lab",
  description:
    "Three running experiments — a generative instrument, a systems-failure simulator, and in-browser computer vision. You operate something real, not watch something staged.",
};

const onlineCount = labExperiments.filter((e) => e.status === "online").length;

export default function LabPage() {
  return (
    <div>
      <div className="border-b border-border px-6 py-12 lg:px-12 lg:py-16">
        <p className="mb-3 font-mono text-xs tracking-wide text-accent">/lab</p>
        <h1 className="mb-3 text-2xl font-medium text-ink lg:text-3xl">Lab</h1>
        <p className="mb-8 max-w-xl leading-relaxed text-ink-muted">
          The experimental division of this environment — small, real systems you operate directly
          rather than case studies you read about.
        </p>

        <dl className="mb-8 grid max-w-md grid-cols-3 gap-4 font-mono text-xs">
          <div>
            <dt className="text-ink-dim">EXPERIMENTS ONLINE</dt>
            <dd className="mt-1 text-lg text-ink">{onlineCount}</dd>
          </div>
          <div>
            <dt className="text-ink-dim">PRODUCTION DATA</dt>
            <dd className="mt-1 text-lg text-ink">0</dd>
          </div>
          <div>
            <dt className="text-ink-dim">SYSTEMS READY</dt>
            <dd className="mt-1 text-lg text-ink">{labExperiments.length}</dd>
          </div>
        </dl>

        <div className="max-w-md rounded-md border border-dashed border-border-strong bg-surface px-4 py-3 shadow-[var(--shadow-panel)]">
          <p className="mb-1 font-mono text-[10px] tracking-wide text-ink-dim">OPERATING PRINCIPLE</p>
          <p className="text-sm leading-relaxed text-ink-muted">
            You are operating something real, not watching something staged. Simulations are always
            labeled as simulations — nothing here pretends to be production data.
          </p>
        </div>
      </div>

      <div>
        {labExperiments.map((experiment) => (
          <LabExperimentRow key={experiment.slug} experiment={experiment} />
        ))}
      </div>
    </div>
  );
}
