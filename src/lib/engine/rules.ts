import type { ArchitectureNode, ArchitectureResult, ExperienceLink, Requirement } from "./types";
import { DEFAULT_CONSTRAINTS } from "./types";
import { getSystem } from "@/lib/content/systems";
import { diffArchitectures } from "./diff";

function sys(slug: string): ExperienceLink {
  const s = getSystem(slug);
  return { label: s?.name ?? slug, href: `/systems/${slug}` };
}

const gokwik: ExperienceLink = { label: "GoKwik production checkout/payments work", href: "/history" };
const thisPortfolio: ExperienceLink = { label: "This portfolio itself", href: "/capabilities" };
const thisEngine: ExperienceLink = { label: "Engine's own architecture (this page)", href: "/engine" };

/**
 * Every citation here resolves to something real and auditable (Blueprint
 * §10, §21) — nodes never reference a technology or a piece of experience
 * that isn't in /lib/content/systems.ts or /lib/content/history.ts.
 */
function extensionArchitecture(): ArchitectureNode[] {
  return [
    {
      key: "ui",
      label: "EXTENSION UI",
      included: true,
      choice: "Popup + content script, no separate hosted frontend",
      why: "A browser extension lives inside the page it's helping with — the interface is a lightweight popup and a content script, not a full app shell.",
      experience: [sys("brand-inspector"), sys("kwiklookup")],
    },
    {
      key: "browser-apis",
      label: "BROWSER APIS",
      included: true,
      choice: "Chrome Extension APIs (storage, tabs, scripting)",
      why: "The extension needs to read and act on the current page, and persist small bits of state locally — the browser's own extension APIs cover both without needing a server.",
      experience: [sys("brand-inspector"), sys("kwiklookup")],
    },
    {
      key: "backend",
      label: "BACKEND",
      included: false,
      why: "Not required for the MVP. Most of what an extension like this needs to do can run entirely client-side, inside the browser.",
      experience: [],
    },
    {
      key: "distribution",
      label: "PACKAGING / DISTRIBUTION",
      included: true,
      choice: "Chrome Web Store listing, versioned builds",
      why: "Distribution is part of the architecture for an extension in a way it isn't for a web app — it has to be packaged and reviewed, not just deployed.",
      experience: [sys("kwiklookup")],
    },
  ];
}

function standardArchitecture(req: Requirement): ArchitectureNode[] {
  const isSimpleWebsite = req.product === "website";
  const { timeline, teamSize, risk, scale } = req.constraints;
  const isPrototype = timeline === "prototype";
  const isTeam = teamSize === "team";
  const isLargeScale = scale === "100k";
  const nodes: ArchitectureNode[] = [];

  nodes.push({
    key: "frontend",
    label: "FRONTEND",
    included: true,
    choice: isSimpleWebsite
      ? "Next.js (static-friendly) + Tailwind CSS"
      : isTeam
        ? "Next.js + TypeScript + Tailwind CSS, with a shared component library so more than one person can build UI without stepping on each other"
        : "Next.js + TypeScript + Tailwind CSS",
    why: isSimpleWebsite
      ? "A site like this doesn't need client-app complexity — a fast, mostly-static Next.js build keeps it simple and quick to load."
      : isTeam
        ? "The same app shell as a solo build, plus enough shared structure (a component library, agreed conventions) that a team doesn't quietly diverge into three different UI styles."
        : "A real app shell — routing, rendering where it actually helps, and a component system that scales as the product grows.",
    experience: [thisPortfolio],
  });

  const needsBackend = !isSimpleWebsite;
  nodes.push({
    key: "backend",
    label: "BACKEND",
    included: needsBackend,
    choice: !needsBackend
      ? undefined
      : isTeam
        ? "A small dedicated service, split by domain so a team can own pieces independently"
        : "Next.js API routes / a small dedicated service if it outgrows that",
    why: isSimpleWebsite
      ? "Not required for the MVP. Static pages plus a form handler cover this — there's no logic here that needs a standing server yet."
      : isTeam
        ? "With more than one person building this, a monolith with unclear ownership gets painful fast — splitting by domain early costs little and saves a later untangling."
        : "Something has to own the business logic and talk to the database — kept in the same codebase as the frontend for as long as that's simpler to run.",
    experience: needsBackend ? [sys("nightshift-ai")] : [],
  });

  const needsDatabase = !isSimpleWebsite;
  nodes.push({
    key: "database",
    label: "DATABASE",
    included: needsDatabase,
    choice: !needsDatabase
      ? undefined
      : isPrototype
        ? "A hosted Postgres (Supabase/Neon) — don't operate your own database for a prototype"
        : "PostgreSQL",
    why: needsDatabase
      ? isPrototype
        ? "Relational data still fits best here, but a prototype doesn't need to own its own database server — a hosted one gets you the same schema with none of the operational overhead."
        : "Relational data with real relationships — accounts, orders, decisions that need to be auditable later — is exactly what Postgres is built for."
      : "Not required for the MVP. There's no persistent, structured data here yet to justify a database.",
    experience: needsDatabase ? [gokwik, sys("ai-job-market-intelligence")] : [],
  });

  const includeCaching = needsBackend && isLargeScale;
  nodes.push({
    key: "caching",
    label: "CACHING",
    included: includeCaching,
    choice: includeCaching ? "Redis (or equivalent) in front of the hottest reads" : undefined,
    why: includeCaching
      ? "Request volume at this scale makes synchronous reads a bottleneck before anything else does — that's the same pattern I've seen show up first in high-traffic checkout paths, not a default I reach for on every build."
      : "Not required yet. At this scale, straight reads against the database are still fast enough — this is exactly the kind of thing that's premature at 1,000 users and overdue at 100,000.",
    experience: includeCaching ? [gokwik] : [],
  });

  nodes.push({
    key: "ai",
    label: "AI",
    included: req.needsAI,
    choice: req.needsAI ? "OpenAI/Gemini API behind a narrow, constrained agent workflow" : undefined,
    why: req.needsAI
      ? "AI earns its place here because there's an actual decision or explanation it needs to produce — not because it's expected by default."
      : "Not required for the MVP. Nothing here needs a model making decisions — adding AI now would be complexity without a job to do.",
    experience: req.needsAI ? [sys("nightshift-ai"), sys("ai-job-market-intelligence")] : [],
  });

  const authDeferrable = isPrototype && !req.multiTenant;
  const includeAuth = req.needsAuth && !authDeferrable;
  nodes.push({
    key: "auth",
    label: "AUTHENTICATION",
    included: includeAuth,
    choice: !includeAuth
      ? undefined
      : req.multiTenant
        ? "Session-based auth, multi-tenant from day one"
        : "Simple auth (email/password or a magic link)",
    why: includeAuth
      ? "There are user-specific accounts or data here, so something has to know who's asking."
      : req.needsAuth && authDeferrable
        ? "There's real account/user logic coming, but a prototype can validate the workflow behind one hardcoded test user first — real auth is the first thing to add once the idea is proven, not before."
        : "Not required for the MVP. There's nothing user-specific to protect yet — adding accounts now would be a login screen with nothing behind it.",
    experience: includeAuth ? [thisPortfolio] : [],
  });

  nodes.push({
    key: "payments",
    label: "PAYMENTS",
    included: req.needsPayments,
    choice: !req.needsPayments
      ? undefined
      : isPrototype
        ? "Sandbox / test-mode checkout only — real billing waits for a validated workflow"
        : "Checkout & billing, modeled on real production checkout patterns",
    why: req.needsPayments
      ? isPrototype
        ? "This is the part of the stack I've spent the most real time in, which is exactly why I wouldn't wire up live billing before the core workflow is proven — a sandboxed checkout validates the flow without the operational weight of real money yet."
        : "This is the part of the stack I've spent the most real time in — Shopify checkout, COD/prepaid workflows, and payment flows in production, not just in theory."
      : "Not required for the MVP. The initial version can validate the core workflow without billing.",
    experience: req.needsPayments ? [gokwik] : [],
  });

  const includeObservability = needsBackend && !isPrototype && risk === "careful";
  nodes.push({
    key: "observability",
    label: "OBSERVABILITY",
    included: includeObservability,
    choice: includeObservability
      ? "Structured logging + error tracking, with alerts on what actually matters"
      : undefined,
    why: includeObservability
      ? "Production issues get found by a user before they get found by internal monitoring almost everywhere I've worked — this exists so that's not true here. It's the one node that isn't about shipping the feature, it's about knowing when it breaks."
      : isPrototype
        ? "Not required yet. A prototype's failure mode is 'nobody used it,' not 'it broke at 2am' — this is worth adding the moment there's real traffic to lose."
        : "Skipped deliberately for a move-fast pass — worth revisiting the moment this is carrying real usage.",
    experience: includeObservability ? [gokwik] : [],
  });

  nodes.push({
    key: "deployment",
    label: "DEPLOYMENT",
    included: true,
    choice: isTeam
      ? "Vercel (or a small cloud VM if it needs more control), CI with required review before merge"
      : "Vercel (or a small cloud VM if it needs more control), basic CI",
    why: isTeam
      ? "Same deployment story as solo, plus a review gate — the cost of one extra step per change is small next to what it prevents once more than one person is pushing to the same codebase."
      : "Ships fast, scales without much thought until there's a real reason to move — that reason should show up before the infrastructure does.",
    experience: [thisPortfolio],
  });

  return nodes;
}

/**
 * Engine, pointed at itself. Special-cased because the honest answer to
 * "design a portfolio site like this one" isn't a fresh generation — it's
 * this project's own real decisions, several of which a generic answer
 * would get wrong. Every override below is something actually true of how
 * this site is built, not a flattering rewrite (Blueprint §10, §21).
 */
function selfArchitecture(): { nodes: ArchitectureNode[]; diffFrom: ArchitectureNode[] } {
  const genericReq: Requirement = {
    raw: "a portfolio website",
    product: "website",
    domain: "General",
    needsAI: false,
    multiTenant: false,
    needsPayments: false,
    needsAuth: false,
    constraints: DEFAULT_CONSTRAINTS,
  };
  const generic = standardArchitecture(genericReq);

  const nodes: ArchitectureNode[] = generic.map((n) => ({ ...n }));

  // Fact 1: why filesystem IA instead of a nav bar.
  const frontend = nodes.find((n) => n.key === "frontend")!;
  frontend.choice =
    "Next.js + TypeScript + Tailwind + Framer Motion, with a filesystem-style directory instead of a nav bar";
  frontend.why =
    "A generic marketing site wouldn't need any of this — a persistent shell, a command palette, and a build-something engine that all needed to share state pushed this past what a purely static site can do. The filesystem-style directory (/self, /engine, /systems) instead of a nav bar is deliberate: it's the one visual choice that signals 'this is software, not a brochure' before you've read a word.";

  // Fact 2 + 6: no CMS, content is typed and version-controlled instead.
  const database = nodes.find((n) => n.key === "database")!;
  database.choice = undefined;
  database.why =
    "There's no CMS and no database here — every system, capability, and history entry on this site is a typed file in the codebase, reviewed and version-controlled like everything else. That's slower to update than a CMS, and deliberate: it means Engine can never cite a fact that isn't also sitting in a file you could read yourself.";
  database.experience = [thisPortfolio];

  // Fact 3, 4, 7: deterministic engine, no chatbot, constrained AI layer.
  const ai = nodes.find((n) => n.key === "ai")!;
  ai.why =
    "This project has one AI-shaped feature — Engine, the thing generating this answer right now — and it deliberately isn't a chatbot and doesn't call a model. Every architecture Engine produces comes from rule-based parsing over the real content files above, not an LLM guessing. If this ever grows an actual LLM layer, the plan (Blueprint §10) is that it can only rephrase — never invent a fact, a technology, or a piece of experience. That constraint is the same restraint Engine would recommend to you if you didn't need AI either.";

  // Fact 8: performance is a design constraint, not an afterthought.
  const deployment = nodes.find((n) => n.key === "deployment")!;
  deployment.why =
    "Same deployment story as any solo build — but here it's paired with a hard rule: self-hosted fonts instead of a runtime fetch, static rendering wherever the content allows it, and no dependency added without checking what it costs. Performance was treated as a design constraint from the first commit, not a pass done at the end.";
  deployment.experience = [thisPortfolio, thisEngine];

  nodes.splice(1, 0, {
    key: "state",
    label: "STATE MANAGEMENT",
    included: true,
    choice: "Zustand — separate stores for shell UI, cross-visit session, and Engine's own build session",
    why: "This is the one place this project genuinely outgrew 'simple website.' Engine needed to hold a live, versioned build session, the shell needed session state that survives a route change, and neither of those should leak into the other — a generic marketing site has no reason to carry this.",
    experience: [thisPortfolio, thisEngine],
  });

  return { nodes, diffFrom: generic };
}

function advisoryFor(req: Requirement): string | undefined {
  if (req.product === "portfolio-meta") {
    return "SYSTEM REFERENCE DETECTED — that description matches the site you're using right now. Below is what's actually running, next to what a generic \"marketing website\" answer would have said; the real departures are marked. One fact that isn't a node: the 3D/creative-coding work you might expect from a developer portfolio is deliberately deferred to /lab — it's real to me, but not shipped production experience yet, so it doesn't get to pretend otherwise here.";
  }
  if (req.product === "game") {
    return "The 3D/creative-coding side of this is real to me, but it's still finding its home here — that's what /lab is building toward, not something I'd claim as shipped production experience yet.";
  }
  if (req.product === "weird") {
    return "This didn't map cleanly to a template, which is honest — most interesting problems don't. The architecture below is a reasonable starting shape; the real version of this conversation would be a few follow-up questions, not a generator.";
  }
  return undefined;
}

export function generateArchitecture(
  req: Requirement,
  previous?: ArchitectureNode[] | null
): ArchitectureResult {
  if (req.product === "portfolio-meta") {
    const { nodes, diffFrom } = selfArchitecture();
    return {
      requirement: req,
      nodes,
      advisory: advisoryFor(req),
      diff: diffArchitectures(diffFrom, nodes),
      diffBaselineLabel: "what a generic 'marketing website' recommendation would have said",
    };
  }

  const nodes = req.product === "extension" ? extensionArchitecture() : standardArchitecture(req);
  const diff = previous ? diffArchitectures(previous, nodes) : undefined;
  return {
    requirement: req,
    nodes,
    advisory: advisoryFor(req),
    diff,
    diffBaselineLabel: diff ? "your previous constraints" : undefined,
  };
}
