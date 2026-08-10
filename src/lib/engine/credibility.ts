import type { ArchitectureResult } from "./types";

export interface CredibilitySource {
  label: string;
  href?: string;
  /** Number of included, grounded nodes that cite this source — a real
   *  count read off the architecture's own data, never a stated statistic. */
  count: number;
}

export interface Credibility {
  sources: CredibilitySource[];
  groundedCount: number;
  totalIncluded: number;
}

/**
 * "Why you're qualified" isn't a claim to assert — it's a tally computed
 * from the same citations already attached to the generated nodes. If a
 * build happens to include nothing with real experience behind it, this
 * returns null rather than inventing a number to fill the space.
 */
export function computeCredibility(result: ArchitectureResult): Credibility | null {
  const included = result.nodes.filter((n) => n.included);
  if (included.length === 0) return null;

  const grounded = included.filter((n) => n.experience.length > 0);
  if (grounded.length === 0) return null;

  const sources = new Map<string, CredibilitySource>();
  for (const node of grounded) {
    for (const link of node.experience) {
      const existing = sources.get(link.label);
      if (existing) {
        existing.count += 1;
      } else {
        sources.set(link.label, { label: link.label, href: link.href, count: 1 });
      }
    }
  }

  return {
    sources: Array.from(sources.values()).sort((a, b) => b.count - a.count),
    groundedCount: grounded.length,
    totalIncluded: included.length,
  };
}
