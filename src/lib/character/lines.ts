/**
 * Rare, optional speech bubble lines for the Uptime resident. Deliberately
 * short and low-key — this is a wink, not a chatbot. Matches the site's own
 * dry, technical, no-fabrication voice (see buildlog.ts) rather than generic
 * mascot cheerfulness.
 */
export const SPEECH_LINES: readonly string[] = [
  "Still compiling.",
  "Uptime: good.",
  "Try ⌘K.",
  "Watching, mostly.",
  "No bugs from here.",
];

/** The one deterministic line — shown every time the patrol walk stops to
 *  greet, not gated by the ambient rarity/cooldown rules above. */
export const GREETING_LINE = "Hi.";
