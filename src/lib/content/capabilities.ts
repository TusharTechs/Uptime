/**
 * Capability domains — grouped by what each one enables, not a logo wall.
 * `honestLevel` is the guardrail (Blueprint §16 / §21): it's what keeps the
 * Engine and /capabilities from ever implying more expertise than actually
 * exists. `evidenceSlugs` link to real /systems entries; `evidenceNote`
 * covers real experience that isn't a personal project (i.e. the day job).
 */
export type HonestLevel = "shipped in production" | "built and used" | "learning and applying";

export interface CapabilityDomain {
  slug: string;
  label: string;
  summary: string;
  technologies: string[];
  evidenceSlugs: string[];
  evidenceNote?: string;
  honestLevel: HonestLevel;
}

export const capabilities: CapabilityDomain[] = [
  {
    slug: "ai-automation",
    label: "AI Agents & Automation",
    summary:
      "Using AI where it actually has a job to do — a specific decision or a specific action — not as a bolted-on chat widget.",
    technologies: ["OpenAI APIs", "Gemini", "agent workflows", "LLM applications", "Python automation"],
    evidenceSlugs: ["nightshift-ai", "ai-job-market-intelligence"],
    honestLevel: "built and used",
  },
  {
    slug: "full-stack",
    label: "Full-Stack Engineering",
    summary: "React, Next.js, TypeScript, and the APIs/data layer underneath them, end to end.",
    technologies: ["React", "Next.js", "TypeScript", "APIs", "FastAPI", "PostgreSQL", "Redis"],
    evidenceSlugs: ["nightshift-ai", "ai-job-market-intelligence"],
    evidenceNote: "This portfolio is itself built this way.",
    honestLevel: "built and used",
  },
  {
    slug: "ecommerce",
    label: "E-commerce & Checkout Systems",
    summary: "Shopify, checkout, and payment infrastructure — not from the outside, from inside production.",
    technologies: ["Shopify", "checkout flows", "COD/prepaid workflows", "discounts", "shipping logic", "pixels/analytics"],
    evidenceSlugs: [],
    evidenceNote:
      "Day-to-day production work at GoKwik: checkout and payment flows, COD/prepaid workflows, discounts, shipping logic, tracking, and merchant troubleshooting at scale.",
    honestLevel: "shipped in production",
  },
  {
    slug: "data-ml",
    label: "Data & ML Applications",
    summary: "Turning raw, messy data into something a person can actually read and decide from.",
    technologies: ["Python", "Pandas", "NumPy", "data visualization", "data pipelines"],
    evidenceSlugs: ["ai-job-market-intelligence"],
    honestLevel: "built and used",
  },
  {
    slug: "dev-tooling",
    label: "Developer Tooling & Browser Extensions",
    summary: "Small, sharp tools that remove a specific daily annoyance.",
    technologies: ["Chrome Extension APIs", "JavaScript/TypeScript", "browser automation"],
    evidenceSlugs: ["brand-inspector", "kwiklookup"],
    honestLevel: "shipped in production",
  },
];

export function getCapability(slug: string): CapabilityDomain | undefined {
  return capabilities.find((c) => c.slug === slug);
}
