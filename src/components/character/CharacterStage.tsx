"use client";

import { useEffect, useRef, useState } from "react";
import { CharacterEngine } from "@/lib/character/engine";
import { LivingBehavior, type LivingBehaviorHost } from "@/lib/character/behavior";
import type { CharacterZone } from "@/lib/character/types";
import type { WalkZone } from "@/lib/character/walkZone";
import { GREETING_LINE } from "@/lib/character/lines";
import { useThemeStore } from "@/lib/state/themeStore";
import { SpeechBubble } from "./SpeechBubble";

const GLB_URL = "/character.glb";
/** Cursor is "near" (subtle head-turn) within this radius, and "close"
 *  (worth a one-off glance reaction) within the tighter one below. */
const CURSOR_AWARE_PX = 260;
const CURSOR_NOTICE_PX = 130;
const ACTIVITY_THROTTLE_MS = 800;
const SPEECH_VISIBLE_MS = 3800;

interface CharacterStageProps {
  zone: CharacterZone;
  reducedMotion: boolean;
  paused: boolean;
  /** Fresh walking-zone geometry for whichever zone is active — pure DOM
   *  measurement owned by the parent (it has the zone list), called only
   *  when a movement decision needs it. */
  getWalkZone: () => WalkZone | null;
  /** Applies the character's current wrapper-relative position to the DOM
   *  — a direct style write the parent owns, not React state. Called every
   *  frame while something is moving. */
  setPosition: (x: number, y: number) => void;
  /**
   * Bumped by the parent whenever a layout change (resize/zoom) it detects
   * invalidates whatever geometry the last decision was based on — without
   * this, a resize just shifts what "home" *means* while the character
   * stays at its old literal pixel offset until some unrelated decision
   * happens to notice. Only the *change* matters, not the value (mirrors
   * the old WalkCommand.trigger pattern) — a plain number prop rather than
   * an imperative ref handle, since `next/dynamic`'s ref-forwarding through
   * a lazy-loaded component isn't guaranteed across versions.
   */
  resyncToken?: number;
}

/**
 * Client-only three.js renderer, and — since LivingBehavior needs tight,
 * same-frame coordination between "what the body is animating" and "where
 * it actually is" — owner of the movement brain too. Everything here
 * assumes it was mounted via a dynamic import with `ssr: false`; the parent
 * (UptimeCharacter) only does zone-tracking and DOM geometry/positioning,
 * handed in via `getWalkZone`/`setPosition`.
 */
export function CharacterStage({
  zone,
  reducedMotion,
  paused,
  getWalkZone,
  setPosition,
  resyncToken = 0,
}: CharacterStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<CharacterEngine | null>(null);
  const livingRef = useRef<LivingBehavior | null>(null);
  const zoneRef = useRef(zone);
  const pausedRef = useRef(paused);
  // getWalkZone in particular changes identity whenever the parent's
  // sizing/margin/shared-edges inputs do (an isMobile flip, a resize) —
  // the `host` object handed to LivingBehavior is only ever built once at
  // mount, so it has to go through these refs to always call whichever
  // version is current instead of whatever was captured that first time.
  const getWalkZoneRef = useRef(getWalkZone);
  const setPositionRef = useRef(setPosition);
  const engineReadyRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const lastActivityNotifyRef = useRef(0);
  const prevZoneIdRef = useRef<string | null>(null);
  const disposedRef = useRef(false);
  const speechTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [speechLine, setSpeechLine] = useState<string | null>(null);
  const resolvedTheme = useThemeStore((s) => s.resolved);

  // Kept in sync via effect (not written during render) so the async
  // callbacks below — which fire well after mount, after these have had a
  // chance to run at least once — always read the latest zone/paused.
  useEffect(() => {
    zoneRef.current = zone;
  }, [zone]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  // getWalkZone's identity changes whenever the parent's sizing/margin
  // inputs do (an isMobile breakpoint flip) — that's also exactly when the
  // character should re-anchor, so piggyback the resnap on this same sync
  // rather than needing a separate signal for it. Skips the mount run
  // (nothing to resnap yet — `living` doesn't exist until the effect below
  // constructs it).
  const isFirstWalkZoneSyncRef = useRef(true);
  useEffect(() => {
    getWalkZoneRef.current = getWalkZone;
    if (isFirstWalkZoneSyncRef.current) {
      isFirstWalkZoneSyncRef.current = false;
      return;
    }
    livingRef.current?.resnapToZone();
  }, [getWalkZone]);
  useEffect(() => {
    setPositionRef.current = setPosition;
  }, [setPosition]);
  useEffect(() => {
    return () => {
      if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
    };
  }, []);

  // --- resync: parent detected a layout change (resize/zoom) -------------
  const prevResyncTokenRef = useRef(resyncToken);
  useEffect(() => {
    if (prevResyncTokenRef.current === resyncToken) return;
    prevResyncTokenRef.current = resyncToken;
    livingRef.current?.resnapToZone();
  }, [resyncToken]);

  // --- zone changes: let the behavior know home has moved ------------------
  // Doesn't relocate anything itself — that would just be re-implementing
  // "position mechanically tied to scroll" one level up. LivingBehavior
  // decides for itself when (and whether) to actually walk over, once
  // scrolling has settled.
  useEffect(() => {
    if (prevZoneIdRef.current === null) {
      prevZoneIdRef.current = zone.id;
      return;
    }
    if (prevZoneIdRef.current === zone.id) return;
    prevZoneIdRef.current = zone.id;
    livingRef.current?.notifyZoneChanged();
  }, [zone.id]);

  // --- mount: load engine, start the living behavior, run the render loop -
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    disposedRef.current = false;
    const engine = new CharacterEngine(canvas, {
      glbUrl: GLB_URL,
      isLightTheme: resolvedTheme === "light",
      reducedMotion,
    });
    engineRef.current = engine;

    const rect = container.getBoundingClientRect();
    engine.resize(rect.width || 1, rect.height || 1);

    if (reducedMotion) {
      // Static, respectful of the OS preference: settle on the zone's
      // resting pose and render exactly one frame. No loop, no behavior.
      engine.load().then(() => {
        if (disposedRef.current) return;
        const zoneNow = zoneRef.current;
        const walkZone = getWalkZoneRef.current();
        if (walkZone) setPositionRef.current(walkZone.homeX, walkZone.homeY);
        void engine.playState(zoneNow.restState, 0);
        engine.update(0);
        engine.render();
      });
      return () => {
        disposedRef.current = true;
        engine.dispose();
        engineRef.current = null;
      };
    }

    // The host LivingBehavior talks to. getWalkZone/setPosition are pure
    // DOM and safe to use immediately; the engine-backed methods no-op
    // gracefully if a roll somehow fires before load() resolves (it won't
    // in practice — the first roll is seconds away, load is far quicker —
    // but this keeps a slow network from ever hanging a promise chain).
    const host: LivingBehaviorHost = {
      playState: (state, fade) => engineRef.current?.playState(state, fade) ?? Promise.resolve(),
      turnTo: (direction) => engineRef.current?.turnTo(direction) ?? Promise.resolve(),
      startLoop: (state, fade) => engineRef.current?.startLoop(state, fade),
      getRestState: () => zoneRef.current.restState,
      getArrivalState: () => zoneRef.current.arrivalState,
      getWalkZone: () => getWalkZoneRef.current(),
      setPosition: (x, y) => setPositionRef.current(x, y),
      hasClip: (state) => engineRef.current?.hasClip(state) ?? false,
      onSpeak: (line) => {
        if (speechTimeoutRef.current) clearTimeout(speechTimeoutRef.current);
        setSpeechLine(line);
        speechTimeoutRef.current = setTimeout(() => setSpeechLine(null), SPEECH_VISIBLE_MS);
      },
    };
    const living = new LivingBehavior(host);
    livingRef.current = living;
    living.setSuspended(pausedRef.current);
    living.start(); // places the puppet immediately — no flash at (0,0) while the GLB loads

    let cancelled = false;
    engine.load().then(() => {
      if (cancelled || disposedRef.current) return;
      engineReadyRef.current = true;
      void (async () => {
        await engine.playState("waving", 0.2);
        if (disposedRef.current) return;
        host.onSpeak?.(GREETING_LINE); // first-visit greeting only — see LivingBehavior for everything after
        await engine.playState(zoneRef.current.restState, 0.4);
      })();
    });

    lastTickRef.current = null;
    const tick = (now: number) => {
      rafRef.current = requestAnimationFrame(tick);
      if (pausedRef.current) {
        lastTickRef.current = null;
        return;
      }
      const last = lastTickRef.current;
      lastTickRef.current = now;
      if (last === null) return; // first frame after a pause: just resync dt
      const dt = Math.min((now - last) / 1000, 0.1);
      living.tick(dt);
      if (engineReadyRef.current) {
        engine.update(dt);
        engine.render();
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      disposedRef.current = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      living.dispose();
      livingRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mount-once: reducedMotion / initial theme are read at
    // load time; live theme changes are handled by the effect below without
    // re-creating the whole engine. getWalkZone/setPosition are stable
    // (useCallback in the parent, no changing deps).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reducedMotion]);

  // --- live theme updates ---------------------------------------------------
  useEffect(() => {
    engineRef.current?.applyTheme(resolvedTheme === "light");
  }, [resolvedTheme]);

  // --- pause/resume when scrolled off-screen -------------------------------
  useEffect(() => {
    livingRef.current?.setSuspended(paused);
  }, [paused]);

  // --- resize ---------------------------------------------------------------
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      engineRef.current?.resize(width, height);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // --- cursor awareness (pointer-events: none, so listen on window) -------
  useEffect(() => {
    if (reducedMotion) return;
    let raf: number | null = null;
    const onMove = (e: PointerEvent) => {
      if (raf !== null) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const container = containerRef.current;
        const engine = engineRef.current;
        if (!container || !engine) return;
        const rect = container.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);

        if (dist <= CURSOR_AWARE_PX) {
          engine.setLookTarget(dx / CURSOR_AWARE_PX, dy / CURSOR_AWARE_PX);
        } else {
          engine.setLookTarget(null, null);
        }
        if (dist <= CURSOR_NOTICE_PX) {
          livingRef.current?.notifyCursorNear();
        }
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  // --- scroll: feeds the "stay calm while scrolling" gate + wakes from sleep
  useEffect(() => {
    if (reducedMotion) return;
    const onScroll = () => livingRef.current?.notifyScroll();
    const onActivity = () => {
      const now = Date.now();
      if (now - lastActivityNotifyRef.current < ACTIVITY_THROTTLE_MS) return;
      lastActivityNotifyRef.current = now;
      livingRef.current?.notifyActivity();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onActivity, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onActivity);
    };
  }, [reducedMotion]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="pointer-events-none block h-full w-full" />
      <SpeechBubble line={speechLine} side={zone.side} />
    </div>
  );
}
