/**
 * The Lab's structured content — this file is the entire reason experiment
 * 6, 10, or 20 doesn't require touching the shell. Every experiment is a
 * record here plus one interactive component; the index page, the detail
 * shell, and routing all read from this list rather than knowing about any
 * individual experiment.
 *
 * `personality` selects which shell presentation an experiment gets (its
 * interactive surface, its permission story, its status chip) — the shell
 * stays consistent, experiments are allowed to behave differently. Adding a
 * fourth personality later is additive, not a rewrite.
 */
export type ExperimentPersonality = "instrument" | "simulation" | "sensor";
export type ExperimentStatus = "online" | "requires-camera";

export interface LabExperiment {
  number: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  personality: ExperimentPersonality;
  status: ExperimentStatus;
  hypothesis: string;
  interaction: string;
  technology: string[];
  difficulty: string;
  learnings: string;
  skills: string[];
  sourceNote?: string;
  connections?: { label: string; href: string }[];
}

export const labExperiments: LabExperiment[] = [
  {
    number: "01",
    slug: "the-signal",
    name: "The Signal",
    tagline: "An instrument, not an animation.",
    category: "GENERATIVE / REAL-TIME",
    personality: "instrument",
    status: "online",
    hypothesis:
      "A deterministic field of coupled particles can behave like a real dynamical system — with recognizable states (stable, oscillating, unstable, collapsed) — if the parameters map to real physical analogues instead of being tuned to just look nice.",
    interaction:
      "Seven sliders — entropy, density, frequency, attraction, interference, viscosity, and stability — each perturb the same running system. The field's current state is computed every frame from its own motion, not asserted by the UI.",
    technology: ["Canvas 2D", "requestAnimationFrame", "deterministic force simulation"],
    difficulty:
      "Keeping the state classifier (stable / oscillating / unstable / collapsed) honest — it has to be derived from the system's actual kinetic variance and drift each frame, not from which sliders are currently turned up, otherwise the labels would be decorative rather than true.",
    learnings:
      "Small, physically-named parameters compose into surprisingly rich emergent behavior — most of the 'interesting' states of the field were never explicitly programmed, they fall out of the interaction between a handful of simple forces.",
    skills: ["Real-time simulation", "numerical stability", "deterministic systems design"],
  },
  {
    number: "02",
    slug: "failure-lab",
    name: "Failure Lab",
    tagline: "Break a system. Watch the reasoning happen.",
    category: "SYSTEMS / SIMULATION",
    personality: "simulation",
    status: "online",
    hypothesis:
      "The instinct that makes a request pipeline resilient — backpressure, circuit breaking, load shedding, recovery — is more convincing demonstrated than described, if the propagation is actually computed rather than scripted per scenario.",
    interaction:
      "A five-stage pipeline (Traffic → Checkout → Payment → Orders → Fulfillment) with five live parameters (traffic load, payment failure rate, database pressure, network latency, service availability). Every tick recomputes queue depth, latency, and throughput per stage from the tick before it — nothing about a cascade is pre-authored. Four optional incident scenarios script realistic parameter changes over time; the visitor can still intervene freely during any of them.",
    technology: ["Deterministic tick-based simulation", "finite-state circuit breaker", "computed event log"],
    difficulty:
      "Deriving the live event stream and the post-incident outcome summary (time to recovery, primary failure, key decision) directly from simulation state transitions, so every log line and every outcome field is provably computed rather than a plausible-sounding canned string.",
    learnings:
      "The shape of this pipeline — and the instinct for where backpressure and circuit breaking need to sit — comes directly from debugging real production Shopify checkout and payment flows, not from reading about distributed systems theory.",
    skills: ["Distributed-systems reasoning", "backpressure & circuit-breaking design", "incident response"],
    connections: [{ label: "Where this instinct comes from — GoKwik, in /history", href: "/history" }],
  },
  {
    number: "03",
    slug: "perception",
    name: "Perception",
    tagline: "Teach the system to see.",
    category: "MACHINE LEARNING / COMPUTER VISION",
    personality: "sensor",
    status: "requires-camera",
    hypothesis:
      "A real hand-landmark model can run entirely inside a browser tab, fast enough to feel like direct manipulation, without any frame ever leaving the device.",
    interaction:
      "With camera access explicitly granted, a hand-landmark model tracks 21 points on one hand in real time and drives an on-screen target. Camera access is never requested until this experiment is opened, and a pointer/touch-driven mode with the same interaction is always available, camera or not.",
    technology: ["MediaPipe Tasks Vision (WASM, in-browser)", "getUserMedia", "Canvas 2D overlay"],
    difficulty:
      "Designing a fallback path that isn't a downgrade in dignity — the pointer mode had to be a first-class version of the same idea, not an apology screen, since a meaningful number of visitors will never grant camera access.",
    learnings:
      "Inference confidence is itself worth surfacing honestly — showing the model's actual detection confidence, rather than hiding uncertainty behind a smooth-looking cursor, is what makes the experiment read as a real ML system instead of a magic trick.",
    skills: ["Applied ML in the browser", "privacy-respecting sensor design", "graceful degradation"],
  },
];

export function getExperiment(slug: string): LabExperiment | undefined {
  return labExperiments.find((e) => e.slug === slug);
}
