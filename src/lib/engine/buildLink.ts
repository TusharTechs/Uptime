import { DEFAULT_CONSTRAINTS, type Constraints } from "./types";

/**
 * A "build" is fully described by two strings' worth of state: the raw
 * problem text and the constraint dials. Because generation is a pure,
 * deterministic function of that state (Blueprint §10), a shareable link
 * only ever needs to encode the *input* — regenerating the architecture
 * from it always reproduces the exact same output. Nothing about the
 * result itself is stored or transmitted.
 */
export interface BuildSeed {
  raw: string;
  constraints: Constraints;
}

const PARAM = "b";

function toBase64Url(json: string): string {
  const base64 = typeof window === "undefined" ? Buffer.from(json, "utf-8").toString("base64") : btoa(json);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return typeof window === "undefined" ? Buffer.from(padded, "base64").toString("utf-8") : atob(padded);
}

export function encodeBuild(seed: BuildSeed): string {
  return toBase64Url(JSON.stringify(seed));
}

function isConstraints(value: unknown): value is Constraints {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.timeline === "prototype" || v.timeline === "production") &&
    (v.teamSize === "solo" || v.teamSize === "team") &&
    (v.risk === "move-fast" || v.risk === "careful")
  );
}

export function decodeBuild(value: string): BuildSeed | null {
  try {
    const parsed = JSON.parse(fromBase64Url(value)) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const p = parsed as Record<string, unknown>;
    if (typeof p.raw !== "string" || !p.raw.trim()) return null;
    const constraints = isConstraints(p.constraints) ? p.constraints : DEFAULT_CONSTRAINTS;
    return { raw: p.raw, constraints };
  } catch {
    return null;
  }
}

/** Builds the shareable `/engine?b=...` URL for the current build. */
export function buildShareUrl(seed: BuildSeed): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const params = new URLSearchParams({ [PARAM]: encodeBuild(seed) });
  return `${origin}/engine?${params.toString()}`;
}

export const BUILD_PARAM = PARAM;
