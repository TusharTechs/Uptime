import type { Constraints, ProductType, Requirement } from "./types";
import { DEFAULT_CONSTRAINTS } from "./types";

/**
 * Deterministic keyword-based intent extraction — no LLM call, no external
 * dependency, nothing to invent. This is Layer 1 of the Engine (Blueprint
 * §10): it does the actual reasoning. A natural-language phrasing layer can
 * sit on top of this later; the facts and the logic never depend on it.
 */
// Order matters: explicit product-form words (SaaS, AI product) must win over
// domain-ish keywords (shopify, merchant) that only describe *who it's for*,
// not *what it is* — otherwise "an AI SaaS for Shopify merchants" mis-detects
// as an e-commerce build instead of a SaaS one. "portfolio-meta" sits above
// everything else on purpose: someone asking Engine to design *this site*
// is a distinct, special-cased request, not a generic website.
const PRODUCT_PATTERNS: Array<[ProductType, RegExp]> = [
  [
    "portfolio-meta",
    /portfolio (site )?like (this|yours)|(this|your) (site|portfolio)\b.*\b(built|design|architecture)|(build|design|clone|rebuild) .{0,20}(this|your) (site|portfolio)|a site like this one/i,
  ],
  ["extension", /chrome extension|browser extension|\bextension\b/i],
  ["saas", /\bsaas\b|subscription|multi-?tenant|platform for/i],
  ["ai-product", /\bai\b|artificial intelligence|\bgpt\b|\bllm\b|machine learning|chatbot|\bagent(s)?\b/i],
  ["automation", /automat|workflow|\bscrape|\bbot\b|background job/i],
  ["dashboard", /dashboard|internal tool|admin panel|analytics tool/i],
  ["game", /\bgame\b|3d experience|\bunity\b|\bwebgl\b|\bshader/i],
  ["ecommerce", /shopify|e-?commerce|\bstore\b|checkout|\bcart\b|\brto\b|merchant/i],
  ["website", /website|landing page|portfolio site|marketing site|brochure site/i],
];

const DOMAIN_PATTERNS: Array<[string, RegExp]> = [
  ["Restaurants", /restaurant|food ?service|cafe|dining/i],
  ["E-commerce", /e-?commerce|retail|shopify|store/i],
  ["Healthcare", /health ?care|clinic|patient|medical/i],
  ["Finance", /fintech|finance|banking|lending|payments company/i],
  ["Education", /education|learning|course|student/i],
  ["Real Estate", /real estate|property|listing/i],
  ["Logistics", /logistics|shipping company|delivery|fleet/i],
];

function detectProduct(text: string): ProductType {
  for (const [type, pattern] of PRODUCT_PATTERNS) {
    if (pattern.test(text)) return type;
  }
  return "weird";
}

function detectDomain(text: string): string {
  for (const [label, pattern] of DOMAIN_PATTERNS) {
    if (pattern.test(text)) return label;
  }
  return "General";
}

export function parseRequirement(
  raw: string,
  chipHint?: ProductType,
  constraints: Constraints = DEFAULT_CONSTRAINTS
): Requirement {
  const text = raw.trim();
  const product = chipHint ?? detectProduct(text);
  const domain = detectDomain(text);

  const needsAI =
    product === "ai-product" ||
    /\bai\b|intelligent|smart recommend|predict|automated decision/i.test(text);

  const multiTenant =
    product === "saas" || /multi-?tenant|multiple (businesses|merchants|clients|companies|teams)/i.test(text);

  const needsPayments =
    product === "ecommerce" || /payment|checkout|subscription|billing|\bsell\b|purchase/i.test(text);

  const needsAuth =
    multiTenant ||
    ["saas", "dashboard", "ecommerce"].includes(product) ||
    /log ?in|account|user profile|sign ?up/i.test(text);

  return { raw: text, product, domain, needsAI, multiTenant, needsPayments, needsAuth, constraints };
}
