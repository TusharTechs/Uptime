import { BuildSomethingCTA } from "@/components/shared/BuildSomethingCTA";
import { DirectoryPreview } from "@/components/shared/DirectoryPreview";
import { ActivityFeed } from "@/components/home/ActivityFeed";

/** ENTRY — the environment's idle state, alive through real session/Engine state (Blueprint §2). */
export default function Home() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-16 lg:px-12 lg:py-24">
      <div className="space-y-5">
        <p className="font-mono text-xs tracking-wide text-ink-dim">~/</p>
        <h1 className="max-w-xl text-3xl font-medium leading-tight text-ink lg:text-4xl">
          You&rsquo;re inside the environment where I build things.
        </h1>
        <p className="max-w-lg leading-relaxed text-ink-muted">
          Full-stack, AI, and e-commerce engineering. Most days that means debugging real
          production checkout systems at GoKwik — everything else here started as something
          that annoyed me enough to automate.
        </p>
        <p className="max-w-lg text-sm leading-relaxed text-ink-dim">
          Tell it what you&rsquo;re trying to build and watch it design a real architecture, or
          look around first.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <BuildSomethingCTA variant="hero" />
        <span className="hidden font-mono text-xs text-ink-dim lg:inline">
          or look around — the directory is on the left
        </span>
        <span className="font-mono text-xs text-ink-dim lg:hidden">
          or look around below
        </span>
      </div>

      <ActivityFeed />

      <DirectoryPreview />
    </div>
  );
}
