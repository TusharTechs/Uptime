import type { ProductType } from "@/lib/engine/types";

export const PRODUCT_CHIPS: Array<{ type: ProductType; label: string }> = [
  { type: "website", label: "Website" },
  { type: "saas", label: "SaaS" },
  { type: "ai-product", label: "AI Product" },
  { type: "automation", label: "Automation" },
  { type: "ecommerce", label: "E-commerce" },
  { type: "dashboard", label: "Dashboard / Internal Tool" },
  { type: "extension", label: "Browser Extension" },
  { type: "game", label: "Game / 3D" },
  { type: "weird", label: "Something Weird" },
];
