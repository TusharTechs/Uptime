import type { Metadata } from "next";
import Link from "next/link";
import { buildLog } from "@/lib/content/buildlog";
import { UptimeCharacter } from "@/components/character/UptimeCharacter";
import { selfCharacterZones } from "./characterZones";

export const metadata: Metadata = {
  title: "Self",
  description:
    "Who built this, and why — a Customer Success Engineer at GoKwik who spends most days inside real production checkout systems, and builds everything else out of what that leaves curious.",
};

const FIELDS = [
  { label: "IDENTITY", value: "Tushar Agrawal" },
  { label: "CURRENT ENVIRONMENT", value: "GoKwik — Customer Success Engineer, Merchant Care" },
  { label: "STATUS", value: "Building, in production, most days" },
  { label: "SYSTEMS RUN", value: "AI · Full-Stack · E-commerce · Automation · Data/ML · Dev Tools" },
  { label: "HISTORY", value: "GoKwik → Flash Digital Solutions → Blu Parrot" },
];

export default function SelfPage() {
  return (
    <div className="relative">
      <UptimeCharacter zones={selfCharacterZones} />

      <div id="self-identity" className="border-b border-border px-6 py-12 lg:px-12 lg:py-16">
        <p className="mb-3 font-mono text-xs tracking-wide text-accent">/self</p>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-medium text-ink lg:text-3xl">Self</h1>
          <span className="rounded-full border border-border-strong px-2.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-muted">
            ABOUT
          </span>
        </div>
        <dl id="self-identity-content" className="max-w-xl space-y-2">
          {FIELDS.map((f) => (
            <div key={f.label} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
              <dt className="shrink-0 font-mono text-xs text-ink-dim sm:w-48">{f.label}</dt>
              <dd className="text-sm text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div id="self-narrative" className="max-w-2xl space-y-5 px-6 py-10 leading-relaxed text-ink-muted lg:px-12 lg:py-14">
        <p>
          Most of what&rsquo;s on this site didn&rsquo;t start as a personal project. It started as a
          production bug at GoKwik, or a manual task at Flash Digital Solutions and Blu Parrot that got
          annoying enough to automate.
        </p>
        <p>
          I work full-time as a Customer Success Engineer on GoKwik&rsquo;s Merchant Care team — which is a
          longer way of saying I spend most days inside real Shopify checkout and payment infrastructure,
          watching what actually breaks and why. That&rsquo;s different from reading about e-commerce
          systems. It&rsquo;s debugging them in production, for merchants who are losing money while
          you&rsquo;re on the call.
        </p>
        <p>
          Everything else — <Link href="/systems/nightshift-ai" className="text-accent hover:underline">NightShift AI</Link>, the data/ML work, the browser extensions —
          happens because I&rsquo;m curious about the parts of the stack the day job doesn&rsquo;t touch, and
          because building the thing is usually faster than staying annoyed by its absence. I&rsquo;m not
          equally expert in everything on this site. I&rsquo;m reliably good at figuring out the part I
          don&rsquo;t know yet — which is most of what building software actually is.
        </p>
        <p className="pt-2">
          If you want the more literal version of this — see{" "}
          <Link href="/history" className="text-accent hover:underline">/history</Link> for the roles, or{" "}
          <Link href="/capabilities" className="text-accent hover:underline">/capabilities</Link> for what
          I can actually do with them. Or skip straight to{" "}
          <Link href="/engine" className="text-accent hover:underline">/engine</Link> and watch this experience
          reason through an actual problem.
        </p>
      </div>

      <div id="self-buildlog" className="border-t border-border px-6 py-10 lg:px-12 lg:py-14">
        <p className="mb-1 font-mono text-xs tracking-wide text-accent">BUILD LOG</p>
        <p className="mb-6 max-w-lg text-sm text-ink-muted">
          A few real fixes made while this project was built — phase-labeled, not dated, because
          inventing calendar dates for them would be its own kind of fabrication.
        </p>
        <ul id="self-buildlog-content" className="max-w-2xl space-y-4 border-l border-border pl-5">
          {buildLog.map((entry, i) => (
            <li key={i}>
              <p className="font-mono text-[11px] tracking-wide text-ink-dim">{entry.phase}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{entry.note}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
