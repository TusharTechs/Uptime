"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CharacterZone, ZoneSide } from "@/lib/character/types";
import { computePlayLane, computeSharedEdges, computeWalkZone, type WalkZone } from "@/lib/character/walkZone";

const CharacterStage = dynamic(() => import("./CharacterStage").then((m) => m.CharacterStage), {
  ssr: false,
});

const MOBILE_BREAKPOINT_PX = 768;

// Backstop only, not the primary mechanism — see walkZone.ts's header
// comment. This is what keeps the lane from crossing the page's own edge
// on a narrow/mobile viewport; on any normal desktop width the lane's own
// (character-size-derived) width is always the tighter constraint, so this
// never actually engages.
const SAFETY_MARGIN_DESKTOP = 64;
const SAFETY_MARGIN_MOBILE = 40;

// A resize/zoom narrower than this is noise (subpixel rounding, a
// scrollbar appearing) — not worth re-anchoring over.
const RESIZE_RESNAP_THRESHOLD_PX = 4;

// The render-level clip (Layer 2 safety, see walkZone.ts) is allowed to
// extend this far *toward* content beyond the movement lane's own inner
// edge — enough for SpeechBubble's ~9rem width plus its margin. This is a
// `clip-path` inset on a full-size element, not a repositioned container,
// so it never touches the coordinate space `WalkZone`/`puppetRef` use —
// widening it can never let the character itself stand any closer to
// content than `lane.left` already allows. Only ever grows the clip toward
// real content (never risky — that's not the direction the whitespace bug
// happens in); the outward side always stays exactly at the lane's own
// strict boundary, unwidened.
const CLIP_INWARD_ALLOWANCE_PX = 160;

interface Sizing {
  width: number;
  height: number;
  anchorFraction: number; // where in the zone element's height the puppet centers
}

const DESKTOP_SIZE: Sizing = { width: 108, height: 140, anchorFraction: 0.38 };
// Mobile is a genuinely different treatment, not a scaled-down desktop one:
// smaller footprint, always tucked to one side, anchored nearer the bottom
// of each section instead of floating mid-section where it would overlap
// single-column text.
const MOBILE_SIZE: Sizing = { width: 60, height: 78, anchorFraction: 0.82 };

interface UptimeCharacterProps {
  zones: CharacterZone[];
}

/**
 * Top-level orchestrator mounted once on a page. Owns: responsive sizing,
 * reduced-motion detection, which zone is "active" while scrolling, and
 * exposes DOM geometry (`getWalkZone`) plus a raw position-apply callback
 * (`setPosition`) for CharacterStage's LivingBehavior to drive. Doesn't
 * decide anything about *when* the character moves or what it's doing —
 * that's all owned by LivingBehavior now; this component only answers
 * "where is it safe to stand" and "make it actually appear there".
 *
 * ONE coordinate system throughout — see walkZone.ts's own header comment.
 * `wrapperRef`'s box is the origin for everything: `WalkZone.homeX/minX/
 * maxX` are `wrapperRect`-relative, and `puppetRef`'s transform is set to
 * exactly those numbers, no offset. Two DOM layers exist, but only one of
 * them is a coordinate space:
 *   - `wrapperRef` — full-bleed, the `position: relative` origin
 *     everything measures against and the only thing `puppetRef`'s
 *     transform is relative to. Never itself a movement boundary — using
 *     its own edge as the boundary (inset by a fixed margin) was the
 *     original bug (see walkZone.ts header comment): it's a `flex-1`
 *     layout column with no `max-width`, so it can be far wider than the
 *     actual content.
 *   - `clipRef` — purely a visual safety net (Layer 2), not a second
 *     coordinate space. It's the exact same box as `wrapperRef` (`inset-0`,
 *     unmoved, unresized relative to it) with a `clip-path` applied —
 *     `puppetRef`'s transform means the same thing whether or not this
 *     element exists. Recomputed on every `getWalkZone()` call (which
 *     already happens on every movement decision and on every
 *     resize-triggered resnap — no separate observer needed).
 */
export function UptimeCharacter({ zones }: UptimeCharacterProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const puppetRef = useRef<HTMLDivElement>(null);
  const targetZoneRef = useRef<CharacterZone>(zones[0]);
  // Cache for computeSharedEdges — re-measuring every zone's content box on
  // every call would be wasteful; it only actually changes when the
  // wrapper's width does (a resize/breakpoint change). Keyed by that width
  // so it self-invalidates on resize.
  const sharedEdgesCacheRef = useRef<{ width: number; edges: Map<ZoneSide, number> } | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  // Set when the desktop-sized character wouldn't actually fit between the
  // real content and the hard viewport edge — a narrow *desktop* width can
  // have less real room than the mobile breakpoint itself (this page's own
  // `lg:` padding shrinks right around 1024px, tighter than at some wider
  // "mobile-ish" widths), so this is checked against actual measured room
  // in getWalkZone below, not inferred from the media-query breakpoint.
  const [forceCompact, setForceCompact] = useState(false);
  const [activeZone, setActiveZone] = useState<CharacterZone>(zones[0]);
  const [paused, setPaused] = useState(false);
  const [resyncToken, setResyncToken] = useState(0);

  const useCompact = isMobile || forceCompact;
  const sizing = useCompact ? MOBILE_SIZE : DESKTOP_SIZE;
  const safetyMargin = useCompact ? SAFETY_MARGIN_MOBILE : SAFETY_MARGIN_DESKTOP;

  useEffect(() => {
    targetZoneRef.current = activeZone;
  }, [activeZone]);

  const getSharedEdges = useCallback(
    (wrapperRect: { width: number }): Map<ZoneSide, number> => {
      const cache = sharedEdgesCacheRef.current;
      if (cache && cache.width === wrapperRect.width) return cache.edges;
      const edges = computeSharedEdges(zones);
      sharedEdgesCacheRef.current = { width: wrapperRect.width, edges };
      return edges;
    },
    [zones],
  );

  const getWalkZone = useCallback((): WalkZone | null => {
    const wrapper = wrapperRef.current;
    const clip = clipRef.current;
    const zone = targetZoneRef.current;
    if (!wrapper || !clip || zone.side === "center") return null;
    const el = document.getElementById(zone.elementId);
    if (!el) return null;

    const wrapperRect = wrapper.getBoundingClientRect();
    const sharedEdges = getSharedEdges(wrapperRect);

    // Checked against real measured room, not the media-query breakpoint —
    // see `forceCompact`'s own comment above. Only checked while currently
    // desktop-sized: once compact, MOBILE_SIZE's own (already smaller)
    // footprint is simply what's in play, no further fallback beneath it.
    if (!useCompact) {
      const desktopLane = computePlayLane(zone.side, sharedEdges, wrapperRect, DESKTOP_SIZE.width, SAFETY_MARGIN_DESKTOP);
      const desktopFits = !!desktopLane && desktopLane.width >= DESKTOP_SIZE.width + 8;
      setForceCompact((prev) => (prev === !desktopFits ? prev : !desktopFits));
    }

    const elRect = el.getBoundingClientRect();
    const fraction = zone.anchorFraction ?? sizing.anchorFraction;
    const homeY = elRect.top - wrapperRect.top + elRect.height * fraction - sizing.height / 2;

    const playLane = computePlayLane(zone.side, sharedEdges, wrapperRect, sizing.width, safetyMargin);

    // Purely visual — a `clip-path` inset on the *same* box as wrapperRect
    // (see clipRef's own comment). This never changes what any coordinate
    // means; it only ever hides pixels that would render outside
    // `[lane.left, lane.left + lane.width]`, with `CLIP_INWARD_ALLOWANCE_PX`
    // relaxing *only* the near/content-facing side for SpeechBubble.
    if (playLane) {
      const laneRight = playLane.left + playLane.width;
      const leftInset = zone.side === "left" ? Math.max(0, playLane.left) : Math.max(0, playLane.left - CLIP_INWARD_ALLOWANCE_PX);
      const rightInset =
        zone.side === "left"
          ? Math.max(0, wrapperRect.width - laneRight - CLIP_INWARD_ALLOWANCE_PX)
          : Math.max(0, wrapperRect.width - laneRight);
      clip.style.clipPath = `inset(0 ${rightInset}px 0 ${leftInset}px)`;
    }

    return computeWalkZone(zone, wrapperRect, playLane, sizing.width, sizing.height, homeY);
  }, [sizing.width, sizing.height, sizing.anchorFraction, safetyMargin, getSharedEdges, useCompact]);

  const setPosition = useCallback((x: number, y: number) => {
    const puppet = puppetRef.current;
    if (!puppet) return;
    // No offset — x/y are wrapperRect-relative, exactly as WalkZone
    // returns them, exactly as the clip-path above is expressed in.
    puppet.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  // --- media queries ---------------------------------------------------
  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sizeMq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX}px)`);
    const applyMotion = () => setReducedMotion(motionMq.matches);
    const applySize = () => setIsMobile(sizeMq.matches);
    applyMotion();
    applySize();
    motionMq.addEventListener("change", applyMotion);
    sizeMq.addEventListener("change", applySize);
    return () => {
      motionMq.removeEventListener("change", applyMotion);
      sizeMq.removeEventListener("change", applySize);
    };
  }, []);

  // --- which zone is active while scrolling -----------------------------
  useEffect(() => {
    const elements = zones
      .map((zone) => ({ zone, el: document.getElementById(zone.elementId) }))
      .filter((z): z is { zone: CharacterZone; el: HTMLElement } => !!z.el);
    if (elements.length === 0) return;

    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-zone-id");
          if (id) ratios.set(id, entry.intersectionRatio);
        }
        let bestId: string | null = null;
        let bestRatio = 0;
        for (const [id, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          const next = zones.find((z) => z.id === bestId);
          if (next) setActiveZone((prev) => (prev.id === next.id ? prev : next));
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    for (const { zone, el } of elements) {
      el.setAttribute("data-zone-id", zone.id);
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [zones]);

  // --- visibility of the puppet itself -> pause the three.js loop -------
  useEffect(() => {
    const puppet = puppetRef.current;
    if (!puppet) return;
    const observer = new IntersectionObserver(([entry]) => setPaused(!entry.isIntersecting), { threshold: 0 });
    observer.observe(puppet);
    return () => observer.disconnect();
  }, []);

  // --- resize/zoom: re-anchor rather than leaving the puppet at a pixel
  // offset that layout has since invalidated ------------------------------
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || typeof ResizeObserver === "undefined") return;
    let lastWidth = wrapper.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const width = wrapper.getBoundingClientRect().width;
      if (Math.abs(width - lastWidth) < RESIZE_RESNAP_THRESHOLD_PX) return;
      lastWidth = width;
      sharedEdgesCacheRef.current = null; // stale for the old width
      setResyncToken((t) => t + 1);
    });
    ro.observe(wrapper);
    return () => ro.disconnect();
  }, []);

  const containerStyle = useMemo(
    () => ({ width: sizing.width, height: sizing.height }),
    [sizing.width, sizing.height],
  );

  return (
    <div ref={wrapperRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
      {/* Purely visual clip (Layer 2 safety) — same box as wrapperRef,
          unmoved/unresized; only `clipPath` changes. Not a coordinate
          space — see this component's own header comment. */}
      <div ref={clipRef} className="pointer-events-none absolute inset-0">
        <div ref={puppetRef} className="pointer-events-none absolute left-0 top-0" style={containerStyle}>
          <CharacterStage
            zone={activeZone}
            reducedMotion={reducedMotion}
            paused={paused}
            getWalkZone={getWalkZone}
            setPosition={setPosition}
            resyncToken={resyncToken}
          />
        </div>
      </div>
    </div>
  );
}
