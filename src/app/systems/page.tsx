import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { SystemRow } from "@/components/systems/SystemRow";
import { systems } from "@/lib/content/systems";

export const metadata: Metadata = {
  title: "Systems",
  description:
    "Real things that have shipped or are still being built — NightShift AI, a Chrome extension for storefront inspection, a data pipeline for job-market signal, and more.",
};

export default function SystemsPage() {
  return (
    <>
      <PageHeader
        path="/systems"
        title="Systems"
        description="Real things that have shipped — or are still being built. Not a project grid; these are individual systems, each with its own state."
      />
      <div>
        {systems.map((system, i) => (
          <SystemRow key={system.slug} system={system} index={i} />
        ))}
      </div>
    </>
  );
}
