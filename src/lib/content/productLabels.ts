import type { ProductType } from "@/lib/engine/types";

/** Shared title-case product labels — ParseReadout and the live parse
 *  preview in EngineForm both read from this so they never drift. */
export const PRODUCT_LABELS: Record<ProductType, string> = {
  website: "Website",
  saas: "SaaS",
  "ai-product": "AI Product",
  automation: "Automation",
  ecommerce: "E-commerce",
  dashboard: "Dashboard / Internal Tool",
  extension: "Browser Extension",
  game: "Game / 3D",
  weird: "Unclassified — genuinely different",
  "portfolio-meta": "This Portfolio, Reflected",
};
