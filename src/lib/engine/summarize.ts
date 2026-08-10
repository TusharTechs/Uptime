import type { ArchitectureResult } from "./types";

const PRODUCT_LABELS: Record<string, string> = {
  website: "a website",
  saas: "a SaaS product",
  "ai-product": "an AI product",
  automation: "an automation system",
  ecommerce: "an e-commerce build",
  dashboard: "a dashboard / internal tool",
  extension: "a browser extension",
  game: "a game / 3D experience",
  weird: "something that didn't fit a template",
  "portfolio-meta": "this portfolio, reflected back at itself",
};

/** Turns a generated architecture into the message body that hands off to /channel. */
export function summarizeForChannel(result: ArchitectureResult): string {
  const { requirement, nodes } = result;
  const included = nodes.filter((n) => n.included).map((n) => n.label.toLowerCase());
  const lines = [
    `From the Engine: "${requirement.raw}"`,
    "",
    `That came out as ${PRODUCT_LABELS[requirement.product] ?? requirement.product} for ${requirement.domain.toLowerCase()}, needing ${included.join(", ")}.`,
    "",
    "I'd like to talk through this properly —",
  ];
  return lines.join("\n");
}
