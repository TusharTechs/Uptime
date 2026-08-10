/**
 * The auditable source of truth for real, shipped (or in-progress) work.
 * Both /systems and the Engine's "real experience mapping" read from this
 * single file — the Engine is never allowed to cite a system, technology,
 * or accomplishment that isn't listed here (Blueprint §10, §16).
 */
export type SystemStatus = "building" | "shipped";

export interface System {
  slug: string;
  name: string;
  category: string;
  status: SystemStatus;
  oneLiner: string;
  problem: string;
  approach: string;
  stack: string[];
  role: string;
  flagship?: boolean;
}

export const systems: System[] = [
  {
    slug: "nightshift-ai",
    name: "NightShift AI",
    category: "AI / Autonomous Systems",
    status: "building",
    oneLiner: "The AI employee that works while you sleep.",
    problem:
      "Shopify merchants usually find out about a broken checkout step, a pricing error, or a stuck shipment hours after it started costing them money — from a customer complaint, not from a system that was actually watching.",
    approach:
      "NightShift runs as a set of specialized AI agents that watch a store continuously: detecting issues, prioritizing what's actually urgent, explaining what's happening in plain language, fixing what's genuinely low-risk on its own, and holding anything risky for the merchant's approval. Every action is logged, so the decision trail is auditable after the fact — the trust system is as much the product as the automation is.",
    stack: [
      "LLM-orchestrated agents",
      "Shopify Admin API",
      "Approval / trust workflow engine",
      "Auditable action log",
    ],
    role: "Designing the agent architecture, the approval/trust system, and the Shopify integration layer.",
    flagship: true,
  },
  {
    slug: "ai-job-market-intelligence",
    name: "AI Job Market Intelligence",
    category: "Data / ML",
    status: "shipped",
    oneLiner: "A data pipeline and dashboard that turns scraped job listings into a readable market signal.",
    problem:
      "Job-market trends are scattered across thousands of individual listings — hard to read as a pattern unless someone actually structures the data.",
    approach:
      "Scrapes job-listing data, cleans and structures it with Pandas/NumPy, and surfaces the resulting trends through an interactive Streamlit dashboard, with AI-assisted analysis helping summarize what's actually changed.",
    stack: ["Python", "Pandas", "NumPy", "Streamlit", "AI-assisted analysis", "APIs"],
    role: "Built end-to-end — scraping, analysis, and the dashboard.",
  },
  {
    slug: "brand-inspector",
    name: "Brand Inspector",
    category: "Developer Tooling",
    status: "shipped",
    oneLiner: "A Chrome extension that inspects a storefront's setup at a glance.",
    problem: "Understanding how a live store is actually configured usually means digging through page source by hand.",
    approach: "A browser extension that reads the page in context and surfaces the relevant setup details directly in the browser, without leaving the tab.",
    stack: ["Chrome Extension APIs", "TypeScript / JavaScript"],
    role: "Built solo.",
  },
  {
    slug: "kwiklookup",
    name: "KwikLookup",
    category: "Browser Tooling / Automation",
    status: "shipped",
    oneLiner: "A browser productivity tool for faster day-to-day lookups.",
    problem: "Repetitive manual lookups during merchant troubleshooting eat time that should go to actually solving the problem.",
    approach: "A lightweight Chrome extension that automates the lookup itself, built out of a real recurring annoyance in day-to-day support work.",
    stack: ["Chrome Extension APIs", "JavaScript / TypeScript"],
    role: "Built solo.",
  },
];

export function getSystem(slug: string): System | undefined {
  return systems.find((s) => s.slug === slug);
}

export const flagshipSystem = systems.find((s) => s.flagship);
