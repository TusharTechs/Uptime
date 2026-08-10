/**
 * A real, small log of decisions made while building this project — not a
 * fabricated changelog. Phase-labeled rather than dated: these fixes didn't
 * land on distinct calendar dates, and inventing ones would be exactly the
 * kind of fabrication this site is built to avoid.
 */
export interface BuildLogEntry {
  phase: string;
  note: string;
}

export const buildLog: BuildLogEntry[] = [
  {
    phase: "Phase 2 — Engine",
    note: "Parsing priority got reordered after “an AI SaaS for Shopify merchants” misclassified as e-commerce instead of SaaS — product-form keywords now win over domain keywords.",
  },
  {
    phase: "Phase 2 — Engine",
    note: "A stale-closure bug meant clicking a product chip could submit the previous chip's value instead of the one just clicked.",
  },
  {
    phase: "Phase 2 — History",
    note: "A redundant “Current” label — a badge and a text string both saying the same thing — got collapsed into one.",
  },
  {
    phase: "Phase 2 — Challenge panel",
    note: "Added premise-checking, so asking why something is missing when it's actually included gets a direct correction instead of a confusing non-answer.",
  },
  {
    phase: "Phase 3 — Engine",
    note: "Constraint dials, a shareable/resumable build link, and a self-referential mode (ask it to design this site) were added without loosening the rule set's no-fabrication guarantee.",
  },
];
