import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getSystem, systems } from "@/lib/content/systems";
import { capabilities } from "@/lib/content/capabilities";
import { NightShiftSimulation } from "@/components/systems/NightShiftSimulation";

export function generateStaticParams() {
  return systems.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata(props: PageProps<"/systems/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const system = getSystem(slug);
  if (!system) return { title: "System" };
  return {
    title: system.name,
    description: system.oneLiner,
    openGraph: { title: `${system.name} · Tushar Agrawal`, description: system.oneLiner },
    twitter: { title: `${system.name} · Tushar Agrawal`, description: system.oneLiner },
  };
}

const STATUS_LABEL = { building: "BUILDING", shipped: "BUILT" } as const;

export default async function SystemDetailPage(props: PageProps<"/systems/[slug]">) {
  const { slug } = await props.params;
  const system = getSystem(slug);
  if (!system) notFound();

  const linkedCapabilities = capabilities.filter((c) => c.evidenceSlugs.includes(system.slug));

  return (
    <div>
      <div className="border-b border-border px-6 py-12 lg:px-12 lg:py-16">
        <p className="mb-3 font-mono text-xs tracking-wide text-accent">/systems/{system.slug}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-medium text-ink lg:text-3xl">{system.name}</h1>
          {system.flagship && (
            <span className="rounded-full border border-accent/40 px-2 py-0.5 font-mono text-[10px] tracking-wide text-accent">
              FLAGSHIP
            </span>
          )}
          <span className="rounded-full border border-border-strong px-2.5 py-1 font-mono text-[10px] tracking-wide text-ink-muted">
            STATUS: {STATUS_LABEL[system.status]}
          </span>
        </div>
        <p className="mt-2 font-mono text-xs tracking-wide text-ink-dim">{system.category}</p>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-muted">{system.oneLiner}</p>
      </div>

      <div className="grid gap-10 px-6 py-10 lg:grid-cols-2 lg:px-12 lg:py-14">
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">THE PROBLEM</h2>
          <p className="max-w-md leading-relaxed text-ink">{system.problem}</p>
        </section>
        <section>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">THE APPROACH</h2>
          <p className="max-w-md leading-relaxed text-ink">{system.approach}</p>
        </section>
      </div>

      {system.flagship && (
        <div className="mx-6 mb-4 max-w-2xl rounded-md border border-dashed border-accent/30 bg-surface px-5 py-4 lg:mx-12">
          <p className="text-sm leading-relaxed text-ink-muted">
            This is the system the Engine&rsquo;s AI reasoning draws its credibility from — when{" "}
            <Link href="/engine" className="text-accent hover:underline">
              /engine
            </Link>{" "}
            recommends an AI layer, this is what &ldquo;built and used, not just read about&rdquo; actually
            means: specialized agents, a real approval/trust workflow, and an auditable log of every
            decision.
          </p>
        </div>
      )}

      {system.slug === "nightshift-ai" && <NightShiftSimulation />}

      <div className="flex flex-wrap gap-8 border-t border-border px-6 py-10 lg:px-12">
        <div>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">STACK</h2>
          <ul className="flex flex-wrap gap-2">
            {system.stack.map((t) => (
              <li
                key={t}
                className="rounded-full border border-border-strong px-3 py-1 text-xs text-ink-muted"
              >
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">ROLE</h2>
          <p className="max-w-sm text-sm text-ink-muted">{system.role}</p>
        </div>
        {linkedCapabilities.length > 0 && (
          <div>
            <h2 className="mb-2 font-mono text-xs tracking-wide text-ink-dim">LINKED CAPABILITIES</h2>
            <ul className="space-y-1">
              {linkedCapabilities.map((c) => (
                <li key={c.slug}>
                  <Link href="/capabilities" className="text-sm text-accent hover:underline">
                    → {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {!system.flagship && (
        <div className="border-t border-border px-6 py-6 lg:px-12">
          <p className="max-w-xl text-sm text-ink-muted">
            This is part of what{" "}
            <Link href="/engine" className="text-accent hover:underline">/engine</Link> draws on — describe a
            problem shaped like this one and see it cited directly.
          </p>
        </div>
      )}

      <div className="border-t border-border px-6 py-8 lg:px-12">
        <Link href="/systems" className="font-mono text-xs text-ink-dim hover:text-accent">
          ← back to /systems
        </Link>
      </div>
    </div>
  );
}
