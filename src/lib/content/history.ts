/** System history — real roles, in plain language. Most recent first. */
export interface HistoryEntry {
  org: string;
  role: string;
  period: string;
  summary: string;
  current?: boolean;
}

export const history: HistoryEntry[] = [
  {
    org: "GoKwik",
    role: "Customer Success Engineer, Merchant Care",
    period: "Current",
    current: true,
    summary:
      "Working inside real production Shopify/e-commerce infrastructure — checkout systems, payment flows, COD/prepaid workflows, discounts, shipping logic, tracking, pixels, and analytics. This is where the checkout/payments credibility in the Engine actually comes from: debugging live merchant issues, not reading about them.",
  },
  {
    org: "Flash Digital Solutions",
    role: "Full Stack Developer",
    period: "Prior",
    summary:
      "Full-stack development work outside personal projects — building and shipping features across the stack rather than only in isolation.",
  },
  {
    org: "Blu Parrot",
    role: "Full Stack Developer",
    period: "Prior",
    summary:
      "Earlier full-stack development experience, building the general engineering habits everything since has built on.",
  },
];
