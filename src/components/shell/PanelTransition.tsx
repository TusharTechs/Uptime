"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { directory, findEntryByPath } from "@/lib/content/routes";

type Direction = "forward" | "back" | "deeper";

/**
 * "Structural motion" tier (Blueprint §19): the one animation that always
 * runs, because it communicates "you moved to a different part of the
 * system" rather than "the page reloaded."
 *
 * Direction carries the meaning (Phase 4 research: directed motion, not a
 * generic fade) and mirrors the filesystem metaphor already used for
 * navigation: moving between top-level sections slides laterally, like
 * tabbing across the directory rail — forward through the list slides in
 * from the right, back slides in from the left. Opening a sub-path (a
 * system's detail page) drops in from below, like opening a file.
 *
 * Direction is derived with React's documented "storing information from
 * previous renders" pattern (comparing state to the current pathname during
 * render) rather than a ref, since reading a ref's value during render
 * isn't safe.
 */
export function PanelTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const entry = findEntryByPath(pathname);
  const isDeeper = entry ? pathname !== entry.path : false;

  const [prevPathname, setPrevPathname] = useState(pathname);
  const [direction, setDirection] = useState<Direction>("forward");

  if (pathname !== prevPathname) {
    let nextDirection: Direction = "forward";
    if (isDeeper) {
      nextDirection = "deeper";
    } else {
      const prevEntry = findEntryByPath(prevPathname);
      if (prevEntry && entry) {
        const prevIndex = directory.findIndex((d) => d.slug === prevEntry.slug);
        const nextIndex = directory.findIndex((d) => d.slug === entry.slug);
        nextDirection = nextIndex >= prevIndex ? "forward" : "back";
      }
    }
    setDirection(nextDirection);
    setPrevPathname(pathname);
  }

  const offset =
    direction === "deeper"
      ? { x: 0, y: 14 }
      : direction === "back"
        ? { x: -16, y: 0 }
        : { x: 16, y: 0 };

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={reduceMotion ? false : { opacity: 0, x: offset.x, y: offset.y }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, x: offset.x * -0.35, y: offset.y * -0.35 }}
        transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
