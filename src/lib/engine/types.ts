export type ProductType =
  | "website"
  | "saas"
  | "ai-product"
  | "automation"
  | "ecommerce"
  | "dashboard"
  | "extension"
  | "game"
  | "weird"
  | "portfolio-meta";

/**
 * Constraint dials (Phase 3): the same requirement reshapes under different
 * real-world pressure. Kept to three, each with an honest, defensible effect
 * on the generated nodes — this is meant to demonstrate scoping judgment,
 * not to multiply the surface area of the generator.
 */
export type Timeline = "prototype" | "production";
export type TeamSize = "solo" | "team";
export type RiskTolerance = "move-fast" | "careful";
export type Scale = "1k" | "100k";

export interface Constraints {
  timeline: Timeline;
  teamSize: TeamSize;
  risk: RiskTolerance;
  scale: Scale;
}

export const DEFAULT_CONSTRAINTS: Constraints = {
  timeline: "production",
  teamSize: "solo",
  risk: "careful",
  scale: "1k",
};

export interface Requirement {
  raw: string;
  product: ProductType;
  domain: string;
  needsAI: boolean;
  multiTenant: boolean;
  needsPayments: boolean;
  needsAuth: boolean;
  constraints: Constraints;
}

export interface ExperienceLink {
  label: string;
  href?: string;
}

export interface ArchitectureNode {
  key: string;
  label: string;
  included: boolean;
  choice?: string;
  why: string;
  experience: ExperienceLink[];
}

/** One node's delta between two generations of the same (or a baseline) build. */
export type DiffChange = "added" | "removed" | "changed" | "unchanged";

export interface NodeDiff {
  key: string;
  label: string;
  change: DiffChange;
  reason?: string;
}

export interface ArchitectureResult {
  requirement: Requirement;
  nodes: ArchitectureNode[];
  advisory?: string;
  /** Present when this result should be read against a baseline — a prior
   *  generation (constraints changed) or a generic baseline (self-referential
   *  "build a portfolio like this one" requests). */
  diff?: NodeDiff[];
  diffBaselineLabel?: string;
}

export interface ChallengeEntry {
  question: string;
  answer: string;
}
