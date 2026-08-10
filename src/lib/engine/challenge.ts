import type { ArchitectureNode, ArchitectureResult } from "./types";

/**
 * "Challenge This Design" — a design-review responder, not a chatbot. Every
 * answer is grounded in the four sources the brief specified: the visitor's
 * requirement, the generated architecture, these rules, and the real facts
 * in /lib/content. No LLM call; nothing here can drift from what's true.
 */

const NODE_ALIASES: Record<string, string[]> = {
  frontend: ["frontend", "front-end", "next.js", "nextjs", "react", "ui"],
  backend: ["backend", "back-end", "api", "server"],
  database: ["database", "postgres", "postgresql", "db", "data layer"],
  ai: ["ai", "artificial intelligence", "llm", "agent", "intelligence", "gpt"],
  auth: ["auth", "authentication", "login", "log in", "sign up", "account"],
  payments: ["payment", "payments", "billing", "checkout", "subscription"],
  deployment: ["deploy", "deployment", "vercel", "hosting", "infrastructure"],
  "browser-apis": ["browser api", "chrome api", "extension api"],
  distribution: ["distribution", "chrome web store", "packaging"],
};

const ALTERNATIVES: Array<{
  pattern: RegExp;
  nodeKey: string;
  answer: (node: ArchitectureNode | undefined) => string;
}> = [
  {
    pattern: /firebase/i,
    nodeKey: "database",
    answer: (node) =>
      `Firebase would honestly work fine for a lot of this — it's fast to ship on and I wouldn't talk anyone out of it for a quick MVP. I'd lean ${
        node?.choice ?? "PostgreSQL"
      } when the data has real relationships you'll want to query and audit later (which is the case here); if this were purely about shipping the fastest possible first version with simple data, Firebase is a completely reasonable call.`,
  },
  {
    pattern: /supabase/i,
    nodeKey: "database",
    answer: () =>
      `Supabase is close enough to this stack's philosophy (Postgres underneath) that it's a legitimate alternative, not really a competing choice — it can be a faster way to get the same relational model running with less setup. I'd default to it for a smaller MVP and consider peeling off a dedicated backend later if the logic outgrows what Supabase's client libraries comfortably do.`,
  },
  {
    pattern: /mongo(db)?/i,
    nodeKey: "database",
    answer: () =>
      `Mongo's a fine choice when the data genuinely doesn't have much relational structure — logs, flexible documents, that kind of thing. Here, the data has real relationships (accounts to orders to decisions), and that's specifically where relational databases stop being a preference and start being the right tool.`,
  },
  {
    pattern: /wordpress|squarespace|webflow|no-?code|bubble/i,
    nodeKey: "frontend",
    answer: () =>
      `If this were purely a marketing page with no custom logic, I'd genuinely suggest a no-code tool over building it — that's the honest answer, not a sales pitch for my own stack. The reason to go custom here is everything downstream of the page itself: the logic, the data, the parts that make this a product rather than a page.`,
  },
  {
    pattern: /django|ruby on rails|\brails\b/i,
    nodeKey: "backend",
    answer: () =>
      `Django or Rails would do the job — they're mature, opinionated frameworks built for exactly this kind of thing. I'd reach for them if the team around this already knew Python/Ruby well. Keeping the backend in the same TypeScript codebase as the frontend is a preference for fewer moving parts and one language across the stack, not a claim that it's objectively better.`,
  },
];

function findNode(nodes: ArchitectureNode[], text: string): ArchitectureNode | undefined {
  const lower = text.toLowerCase();
  for (const node of nodes) {
    const aliases = NODE_ALIASES[node.key] ?? [];
    if (lower.includes(node.label.toLowerCase()) || aliases.some((a) => lower.includes(a))) {
      return node;
    }
    if (node.choice && lower.includes(node.choice.toLowerCase().split(" ")[0])) {
      return node;
    }
  }
  return undefined;
}

function summarizeTrims(nodes: ArchitectureNode[]): string {
  const excluded = nodes.filter((n) => !n.included);
  if (excluded.length === 0) {
    return "Honestly, this is already close to the minimum — every node here is included because something concrete needs it. If I had to push further, I'd look hardest at whichever piece has the thinnest justification and ask whether it can wait one more release.";
  }
  const list = excluded.map((n) => `${n.label} (${n.why})`).join(" ");
  return `Already trimmed: ${excluded.map((n) => n.label).join(", ")}. ${list}`;
}

export function answerChallenge(question: string, result: ArchitectureResult): string {
  const q = question.trim();
  if (!q) return "Ask about a specific piece — the database, auth, or whether AI even belongs here — and I'll walk through the reasoning.";

  const lower = q.toLowerCase();

  // "what would you remove / trim / cut from the mvp"
  if (/remove|trim|cut|not essential|minimum|smallest version/i.test(lower)) {
    return summarizeTrims(result.nodes);
  }

  // "why not X" / "couldn't we use X" / "what about X instead"
  for (const alt of ALTERNATIVES) {
    if (alt.pattern.test(lower)) {
      const node = result.nodes.find((n) => n.key === alt.nodeKey);
      return alt.answer(node);
    }
  }

  const node = findNode(result.nodes, lower);
  if (node) {
    const impliesExcluded = /isn'?t|is not|why no\b|not included|missing|left out/i.test(lower);
    const impliesIncluded = /why (is|do we have|include)/i.test(lower) && !impliesExcluded;

    if (node.included) {
      const exp = node.experience.length
        ? ` This connects to real work, not just a preference: ${node.experience.map((e) => e.label).join(", ")}.`
        : "";
      const prefix = impliesExcluded ? "Actually, it is included — " : "";
      return `${prefix}${node.choice ?? node.label}. ${node.why}${exp}`;
    }
    const prefix = impliesIncluded ? "It's not, actually. " : "";
    return `${prefix}${node.label} isn't in this version. ${node.why}`;
  }

  return "Point me at a specific decision — the database, auth, payments, or whether AI even belongs here — and I'll walk through why it's in (or out).";
}
