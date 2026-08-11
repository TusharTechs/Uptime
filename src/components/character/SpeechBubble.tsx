interface SpeechBubbleProps {
  /** Rendered whenever non-null; the caller (CharacterStage) owns the
   *  "extremely rare" timing and clears this back to null itself. Keeping
   *  this component fully controlled/stateless avoids any effect-driven
   *  setState here. */
  line: string | null;
  /** Which side of the character the bubble should sit on, so it never
   *  reads over the page content it's currently standing near. */
  side: "left" | "right" | "center";
}

/**
 * Deliberately tiny and plain — reuses the site's own surface/border/ink
 * tokens rather than inventing a "mascot chat" style. No tail/arrow glyph,
 * no shadow, no gradient; just a quiet label that appears and disappears.
 */
export function SpeechBubble({ line, side }: SpeechBubbleProps) {
  if (!line) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute -top-2 animate-[fadeIn_200ms_ease-out] ${
        side === "left" ? "left-full ml-2" : side === "right" ? "right-full mr-2" : "left-1/2 -translate-x-1/2"
      } max-w-[9rem] whitespace-nowrap rounded-md border border-border-strong bg-surface px-2 py-1 font-mono text-[10px] tracking-wide text-ink shadow-none`}
    >
      {line}
    </div>
  );
}
