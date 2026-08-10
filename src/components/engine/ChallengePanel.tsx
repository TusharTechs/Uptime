"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { ArchitectureResult } from "@/lib/engine/types";
import { answerChallenge } from "@/lib/engine/challenge";
import { useEngineStore } from "@/lib/state/engineStore";

function suggestionsFor(result: ArchitectureResult): string[] {
  const included = result.nodes.filter((n) => n.included && n.key !== "frontend" && n.key !== "deployment");
  const excluded = result.nodes.filter((n) => !n.included);
  const list: string[] = [];
  if (included[0]) list.push(`Why ${included[0].label.toLowerCase()}?`);
  if (excluded[0]) list.push(`Why isn't ${excluded[0].label.toLowerCase()} included?`);
  list.push("What would you remove from the MVP?");
  list.push("Couldn't we use Firebase instead?");
  return list.slice(0, 4);
}

/**
 * An engineering design review, not a chatbot — a log of questions and
 * grounded answers, not chat bubbles (Blueprint §7, brief §7).
 */
export function ChallengePanel({ result }: { result: ArchitectureResult }) {
  const [question, setQuestion] = useState("");
  const challenges = useEngineStore((s) => s.challenges);
  const addChallenge = useEngineStore((s) => s.addChallenge);
  const suggestions = suggestionsFor(result);

  const ask = (q: string) => {
    const text = q.trim();
    if (!text) return;
    const answer = answerChallenge(text, result);
    addChallenge({ question: text, answer });
    setQuestion("");
  };

  return (
    <div className="border-t border-border px-6 py-10 lg:px-12">
      <p className="mb-1 font-mono text-xs tracking-wide text-accent">CHALLENGE THIS DESIGN</p>
      <p className="mb-5 max-w-lg text-sm text-ink-muted">
        Push back on any of it — a review, not a pitch. Ask why something&rsquo;s in, why something&rsquo;s
        out, or what you&rsquo;d cut.
      </p>

      {challenges.length > 0 && (
        <div className="mb-6 space-y-5">
          {challenges.map((c, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="border-l-2 border-border-strong pl-4"
            >
              <p className="mb-1.5 font-mono text-xs text-ink-dim">&ldquo;{c.question}&rdquo;</p>
              <p className="max-w-xl text-sm leading-relaxed text-ink">{c.answer}</p>
            </motion.div>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <input
          id="challenge-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Why PostgreSQL? Couldn't we use Firebase?"
          className="w-full flex-1 rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-dim focus:border-accent/60"
        />
        <button
          type="submit"
          className="whitespace-nowrap rounded-md border border-border-strong px-4 py-2.5 font-mono text-xs text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
        >
          ASK →
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            onClick={() => ask(s)}
            className="rounded-full border border-border-strong px-3 py-1 font-mono text-[11px] text-ink-dim transition-colors hover:border-ink-dim hover:text-ink-muted"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
