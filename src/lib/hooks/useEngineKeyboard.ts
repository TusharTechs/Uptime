"use client";

import { useEffect } from "react";
import type { RefObject } from "react";

/**
 * The keyboard power-path through Engine (Phase 3, approved item #6):
 * arrow keys move focus between architecture node rows, `c` jumps straight
 * to the challenge input, and Cmd/Ctrl+Enter submits whichever form is
 * contextually active. Pure navigation on top of already-focusable elements
 * — nothing here is reachable only by keyboard.
 */
export function useEngineKeyboard(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA";

      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        const challengeInput = document.getElementById("challenge-input") as HTMLInputElement | null;
        const problemInput = document.getElementById("engine-problem-input") as HTMLInputElement | null;
        if (challengeInput && document.activeElement === challengeInput) {
          e.preventDefault();
          challengeInput.form?.requestSubmit();
        } else if (problemInput) {
          e.preventDefault();
          problemInput.form?.requestSubmit();
        }
        return;
      }

      if (!isTyping && e.key.toLowerCase() === "c") {
        const challengeInput = document.getElementById("challenge-input");
        if (challengeInput) {
          e.preventDefault();
          challengeInput.focus();
        }
        return;
      }

      if (!isTyping && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        const root = containerRef.current;
        if (!root) return;
        const rows = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-node-row]"));
        if (rows.length === 0) return;
        const currentIndex = rows.findIndex((el) => el === document.activeElement);
        let nextIndex: number;
        if (currentIndex === -1) {
          nextIndex = e.key === "ArrowDown" ? 0 : rows.length - 1;
        } else {
          nextIndex =
            e.key === "ArrowDown" ? Math.min(currentIndex + 1, rows.length - 1) : Math.max(currentIndex - 1, 0);
        }
        e.preventDefault();
        rows[nextIndex]?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [containerRef]);
}
