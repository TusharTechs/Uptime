"use client";

import { motion } from "framer-motion";
import type { Requirement } from "@/lib/engine/types";
import { useStagedReveal } from "@/lib/hooks/useStagedReveal";
import { PRODUCT_LABELS } from "@/lib/content/productLabels";

export function ParseReadout({ requirement }: { requirement: Requirement }) {
  const fields = [
    { label: "PRODUCT", value: PRODUCT_LABELS[requirement.product] },
    { label: "DOMAIN", value: requirement.domain },
    { label: "INTELLIGENCE", value: requirement.needsAI ? "AI" : "Not required" },
    { label: "USERS", value: requirement.multiTenant ? "Multi-tenant" : "Single tenant" },
  ];
  const revealed = useStagedReveal(fields.length, 200, 150);

  return (
    <div className="px-6 py-8 lg:px-12">
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-1 font-mono text-xs tracking-wide text-accent"
      >
        REQUEST RECEIVED
      </motion.p>
      <p className="mb-4 font-mono text-xs text-ink-dim">Analyzing…</p>
      <dl className="max-w-md space-y-1.5">
        {fields.map((f, i) => (
          <motion.div
            key={f.label}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: i < revealed ? 1 : 0, y: i < revealed ? 0 : 4 }}
            transition={{ duration: 0.3 }}
            className="flex items-baseline gap-2 font-mono text-sm"
          >
            <dt className="text-ink-dim">{f.label}</dt>
            <span className="flex-1 border-b border-dotted border-border" aria-hidden />
            <dd className="text-ink">{f.value}</dd>
          </motion.div>
        ))}
      </dl>
    </div>
  );
}
