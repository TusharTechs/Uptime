"use client";

import { useState } from "react";
import Link from "next/link";
import { useEngineStore } from "@/lib/state/engineStore";
import { summarizeForChannel } from "@/lib/engine/summarize";
import { CONTACT_EMAIL } from "@/lib/content/contact";

/**
 * No email service is wired up yet (Phase 8 MVP) — this composes a mailto:
 * link client-side, which works immediately with zero backend or API keys.
 * Swapping in a real server action + email provider later doesn't change
 * this component's shape, only what `onSubmit` does.
 */
export function ChannelForm() {
  const result = useEngineStore((s) => s.result);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // `result` is already in the store by the time this page mounts (it's set
  // before the visitor navigates here from the Engine), so a lazy initializer
  // is enough — no effect needed to sync it in after the fact.
  const [message, setMessage] = useState(() => (result ? summarizeForChannel(result) : ""));
  const [copied, setCopied] = useState(false);

  const mailtoHref = (() => {
    const subject = encodeURIComponent(
      result ? `Idea from your Engine: ${result.requirement.raw}` : "Let's build something"
    );
    const bodyParts = [message, "", name && `— ${name}`, email && email].filter(Boolean);
    const body = encodeURIComponent(bodyParts.join("\n"));
    return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  })();

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API unavailable — the email is still visible and selectable
    }
  };

  return (
    <div className="px-6 py-10 lg:px-12 lg:py-14">
      {result && (
        <div className="mb-8 max-w-xl rounded-md border border-dashed border-accent/30 bg-surface px-5 py-4">
          <p className="mb-1 font-mono text-[11px] tracking-wide text-accent">FROM /ENGINE</p>
          <p className="text-sm text-ink-muted">
            Picked up what you just built —{" "}
            <span className="text-ink">&ldquo;{result.requirement.raw}&rdquo;</span>. It&rsquo;s already in
            the message below.{" "}
            <Link href="/engine" className="text-accent hover:underline">
              Back to /engine
            </Link>
          </p>
        </div>
      )}

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <span className="font-mono text-sm text-ink">{CONTACT_EMAIL}</span>
        <button
          onClick={copyEmail}
          className="rounded-md border border-border-strong px-3 py-1.5 font-mono text-xs text-ink-muted transition-colors hover:border-accent/50 hover:text-ink"
        >
          {copied ? "copied" : "copy"}
        </button>
      </div>

      <form className="max-w-lg space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name"
            className="rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-dim focus:border-accent/60"
          />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            type="email"
            className="rounded-md border border-border-strong bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-dim focus:border-accent/60"
          />
        </div>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          placeholder="What are you trying to build?"
          className="w-full rounded-md border border-border-strong bg-surface px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-dim focus:border-accent/60"
        />
        <a
          href={mailtoHref}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-3 font-mono text-xs font-semibold tracking-wide text-bg transition-colors hover:bg-accent/90"
        >
          OPEN CHANNEL →
        </a>
        <p className="font-mono text-xs text-ink-dim">Opens your email client, addressed and ready.</p>
      </form>
    </div>
  );
}
