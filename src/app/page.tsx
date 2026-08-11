import Link from "next/link";
import { BuildSomethingCTA } from "@/components/shared/BuildSomethingCTA";
import { DirectoryPreview } from "@/components/shared/DirectoryPreview";
import { ActivityFeed } from "@/components/home/ActivityFeed";
import { flagshipSystem } from "@/lib/content/systems";

/**
 * ENTRY — the environment's idle state, alive through real session/Engine
 * state (Blueprint §2). The first viewport is also this site's comprehension
 * layer: name, role, and a plain sentence on what I build come first — the
 * "environment"/system framing is still here (ActivityFeed, the directory,
 * the Engine link) but it's now something a visitor discovers a few seconds
 * in, not something they have to parse before they know who I am.
 */
export default function Home() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-16 lg:px-12 lg:py-24">
      <div className="space-y-4">
        <p className="font-mono text-xs tracking-wide text-ink-dim">~/</p>
        <div className="space-y-1.5">
          <h1 className="text-3xl font-medium leading-tight text-ink lg:text-4xl">
            Tushar Agarwal
          </h1>
          <p className="font-mono text-xs tracking-wide text-accent">
            AI / FULL-STACK / E-COMMERCE BUILDER
          </p>
        </div>
        <p className="max-w-lg leading-relaxed text-ink-muted">
          I build AI-powered products, developer tools, and e-commerce systems — from production
          checkout infrastructure to autonomous AI systems. Most days that means debugging real
          checkout systems at GoKwik; everything else here started as something that annoyed me
          enough to automate.
        </p>
      </div>

      {flagshipSystem && (
        <Link
          href={`/systems/${flagshipSystem.slug}`}
          className="group block max-w-lg rounded-md border border-dashed border-accent/30 bg-surface px-5 py-4 transition-colors hover:border-accent/50"
        >
          <p className="mb-1.5 font-mono text-[10px] tracking-wide text-accent">
            CURRENTLY BUILDING — MY STRONGEST WORK
          </p>
          <p className="font-medium text-ink transition-colors group-hover:text-accent">
            {flagshipSystem.name}
            <span className="font-normal text-ink-muted"> — {flagshipSystem.oneLiner}</span>
          </p>
          <p className="mt-1.5 text-xs text-ink-dim">
            What problem it solves, why it&rsquo;s interesting, and what I built →
          </p>
        </Link>
      )}

      <p className="max-w-lg text-sm leading-relaxed text-ink-dim">
        <span className="text-ink-muted">I specialize in</span> AI agents &amp; automation,
        full-stack engineering (React/Next.js), and e-commerce &amp; checkout systems — plus
        data/ML and developer tooling on the side. See the full breakdown, with evidence for each,
        at{" "}
        <Link href="/capabilities" className="text-accent hover:underline">
          /capabilities
        </Link>
        .
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/systems"
          className="inline-flex items-center gap-2 rounded-md border border-border-strong px-5 py-3 font-mono text-xs tracking-wide text-ink transition-colors hover:border-accent/60 hover:text-accent"
        >
          SEE THE WORK
          <span className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden>
            →
          </span>
        </Link>
        <BuildSomethingCTA variant="hero" />
      </div>
      <p className="max-w-lg text-xs leading-relaxed text-ink-dim">
        That second button hands a real problem to this site and watches it design an
        architecture — one of a few places where this &ldquo;portfolio&rdquo; is actually a system
        you can operate, not just read. Press{" "}
        <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-mono">⌘K</kbd> anytime to jump
        straight to any part of it.
      </p>

      <ActivityFeed />

      <DirectoryPreview />
    </div>
  );
}
