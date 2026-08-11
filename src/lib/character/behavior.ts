import type { CharacterState } from "./types";
import type { FacingDirection } from "./engine";
import type { WalkZone } from "./walkZone";
import { SPEECH_LINES } from "./lines";

export interface LivingBehaviorHost {
  /** Crossfades to a one-shot or looping state; resolves once a one-shot
   *  clip finishes (immediately for loops). */
  playState: (state: CharacterState, fadeSeconds?: number) => Promise<void>;
  /** Turns the body to face a direction via the turn-in-place clip. */
  turnTo: (direction: FacingDirection) => Promise<void>;
  /** Starts a locomotion clip looping indefinitely — the caller (this
   *  class's own `tick`) decides when the walk is actually over by
   *  physical arrival, not a precomputed duration. */
  startLoop: (state: CharacterState, fadeSeconds?: number) => void;
  /** Current zone's quiet resting state (idle/sitting/excited/whatever a
   *  content-quiet resident does here) — read lazily since the active zone
   *  changes as the visitor scrolls. */
  getRestState: () => CharacterState;
  /** One-off reaction for the zone currently active, if it has one —
   *  played once on actually arriving there (a "zone" relocation), not on
   *  the raw scroll-detected zone change itself, since the character may
   *  not walk over for a while yet. */
  getArrivalState: () => CharacterState | undefined;
  /** Fresh walking-zone geometry for whichever zone is active right now.
   *  Called only when a movement decision actually needs it — never every
   *  frame — since it does real DOM measurement. */
  getWalkZone: () => WalkZone | null;
  /** Applies the character's current wrapper-relative position straight to
   *  the DOM (a direct style write from the caller, not React state) —
   *  called every frame while a leg or vertical settle is in flight. */
  setPosition: (x: number, y: number) => void;
  /** Shows a rare, optional speech bubble. Omit to disable speech. */
  onSpeak?: (line: string) => void;
  /** Whether `state`'s clip actually exists in the loaded GLB. Lets the
   *  decision loop filter a wishlist (e.g. a future `peek`) down to what's
   *  real instead of spending a decision on a silent no-op. Optional so a
   *  host that hasn't wired it up just gets everything treated as present. */
  hasClip?: (state: CharacterState) => boolean;
}

// --- decision cadence ------------------------------------------------------
const ROLL_MIN_MS = 6000;
const ROLL_MAX_MS = 10_000;
// Used instead of the normal cadence right after scrolling settles with a
// zone relocation pending, so noticing "the visitor is somewhere new" feels
// reasonably prompt without being instant.
const RELOCATE_RECHECK_MS = 2200;
// Nothing gets decided while this quiet a window since the last scroll
// event hasn't elapsed — reacts to where the visitor lands, not to every
// intermediate pixel of a scroll gesture.
const SCROLL_CALM_MS = 700;
// Once scrolling has been still for roughly this long, the resident gets a
// one-time bonus chance to go explore — "the visitor stopped somewhere,
// maybe there's something to look at nearby" — independent of the normal
// roll cadence, which could otherwise take up to ROLL_MAX_MS to notice the
// same thing. One shot per scroll-then-stop (see `scrollSettleHandled`),
// not a recurring nudge.
const SCROLL_SETTLE_MS = 2600;
const SCROLL_SETTLE_EXPLORE_CHANCE = 0.5;

/**
 * What a settled decision roll actually does. Weights are a starting point
 * per the brief, not exact math — the one deliberate reinterpretation is
 * "sleep/rest": rolling it independently every ~8s would make sleep trigger
 * on a random cadence completely unrelated to how long the visitor's
 * actually been away, which is the opposite of "uncommon enough to feel
 * like an easter egg". Real inactivity-based sleep (`checkSleep`, below)
 * already covers that; this table's `idle` share absorbs that weight
 * instead. Everything else matches the brief directly: idle is still the
 * majority outcome, but at ~40% *combined* chance of doing something
 * *per roll*, and a roll every 6-10s, a 60-90s visit reliably shows several
 * different behaviors — the previous tune (a separate 80% "do nothing" gate
 * stacked on top of an already-sparse sub-distribution) made real action
 * roughly 20x rarer than intended, which is what read as "frozen".
 */
type DecisionKind = "idle" | "look_around" | "walk" | "sit" | "wave" | "excited";
const DECISION_WEIGHTS: ReadonlyArray<{ kind: DecisionKind; weight: number }> = [
  { kind: "idle", weight: 0.6 },
  { kind: "look_around", weight: 0.15 },
  { kind: "walk", weight: 0.15 },
  { kind: "sit", weight: 0.05 },
  { kind: "wave", weight: 0.03 },
  { kind: "excited", weight: 0.02 },
];
// A hard backstop, not the primary driver — at a 15% roll-chance and a
// 6-10s cadence, "zero walks in a given ~90s stretch" is unlikely but not
// impossible (roughly one in six, over ~14 rolls), and "the character
// visibly never moved" is an explicit must-not. If this much time passes
// with no actual move, the next decision is walk, full stop, overriding
// whatever the dice say — a correction on top of the weighted table, not a
// replacement for it.
const WALK_GUARANTEE_MS = 40_000;
const DECISION_STATE: Record<Exclude<DecisionKind, "idle" | "walk">, CharacterState> = {
  look_around: "looking_around",
  sit: "sitting",
  wave: "waving",
  excited: "excited",
};

function pickWeighted(weights: ReadonlyArray<{ kind: DecisionKind; weight: number }>): DecisionKind {
  const r = Math.random();
  let acc = 0;
  for (const w of weights) {
    acc += w.weight;
    if (r < acc) return w.kind;
  }
  return weights[weights.length - 1].kind;
}

// Long enough that a one-minute watch won't reliably catch it — sleep is
// meant to read as a rare, easter-egg-ish thing you stumble on, not a timer
// you can set your watch by.
const SLEEP_AFTER_MS = 100_000;
const SLEEP_CHECK_MS = 5_000;
// Cursor "notice" is a courtesy acknowledgment, not a following behavior —
// a real cooldown, and even once it's off cooldown it only actually reacts
// some of the time (see CURSOR_NOTICE_CHANCE below), so a visitor who keeps
// their mouse near the character isn't rewarded with it staring back. The
// continuous head-turn-toward-cursor (see CharacterEngine.setLookTarget,
// driven by the render loop, never React state) is the actual "subtle
// awareness" — this is just the occasional extra glance on top of that.
const CURSOR_NOTICE_COOLDOWN_MS = 30_000;
const CURSOR_NOTICE_CHANCE = 0.4;

// Speech is a garnish on an already-rare decision, gated again on top of
// that: only ~1 in 8 of the already-sparse "do something" rolls, and only
// after a long cooldown. The character's physical behavior should carry
// almost all of its personality — see lines.ts.
const SPEECH_CHANCE = 0.12;
const SPEECH_COOLDOWN_MS = 90_000;

// After this many wander legs without a trip home, the next movement
// decision is forced to be "go home" instead of another random wander —
// keeps it from drifting indefinitely.
const LEGS_BEFORE_HOME_BIAS = 3;
const ARRIVE_EPS_PX = 1.5;
const VERTICAL_SETTLE_MS = 650;

// Walking physics — smooth accel, smooth (slightly harder) decel, no
// teleporting. Braking distance = speed² / (2·decel), so it always comes
// to rest exactly at the target rather than overshooting or snapping.
const WALK_MAX_SPEED = 70; // px/s
const RUN_MAX_SPEED = 130;
const ACCEL_PX_S2 = 160;
const DECEL_PX_S2 = 220;
const RUN_CHANCE = 0.25;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface Leg {
  toX: number;
  direction: 1 | -1;
  speed: number;
  maxSpeed: number;
  resolve: () => void;
}

interface VerticalTween {
  fromY: number;
  toY: number;
  elapsedMs: number;
  durationMs: number;
  resolve: () => void;
}

/**
 * Owns "what is the resident doing right now" end to end: the decision loop
 * (mostly idle, occasionally a fidget or a walk), the physics that actually
 * move it, and when to talk. Zero DOM/three.js knowledge of its own — the
 * host callbacks are the only way in or out, so this stays testable and
 * reusable independent of how any particular page wires up its zones.
 */
export class LivingBehavior {
  private x = 0;
  private y = 0;
  private positioned = false;
  private leg: Leg | null = null;
  private verticalTween: VerticalTween | null = null;

  private rollTimer: ReturnType<typeof setTimeout> | null = null;
  private sleepCheckTimer: ReturnType<typeof setInterval> | null = null;
  private lastActivity = Date.now();
  /** Timestamp of the last time it actually moved (walked, not just
   *  fidgeted in place) — feeds WALK_GUARANTEE_MS. */
  private lastMoveAt = Date.now();
  private lastScroll = 0;
  private lastCursorNotice = 0;
  private lastSpeech = 0;
  private legsSinceHome = 0;
  private pendingRelocate = false;
  /** False right after a scroll event, until either the scroll-settle bonus
   *  roll has consumed it or a new scroll resets it — one explore-chance
   *  per scroll-then-stop, not a recurring nudge every roll thereafter. */
  private scrollSettleHandled = true;
  /** x of wherever the last completed move actually ended (home or a wander
   *  spot) — lets `wander()` avoid immediately re-picking the same spot,
   *  which is what turns a short list of destinations back into a
   *  mechanical back-and-forth. */
  private lastSpotX: number | null = null;

  private sleeping = false;
  private busy = false;
  private disposed = false;
  private suspended = false;

  constructor(private host: LivingBehaviorHost) {}

  start() {
    if (this.disposed) return;
    this.placeAtHome();
    this.scheduleNextRoll();
    this.sleepCheckTimer = setInterval(() => this.checkSleep(), SLEEP_CHECK_MS);
  }

  dispose() {
    this.disposed = true;
    this.clearRollTimer();
    if (this.sleepCheckTimer) clearInterval(this.sleepCheckTimer);
  }

  /** Pauses all scheduling (off-screen or `prefers-reduced-motion`) without
   *  tearing this down. */
  setSuspended(suspended: boolean) {
    this.suspended = suspended;
  }

  /** Call on scroll/click/keydown (throttled by the caller). */
  notifyActivity() {
    this.lastActivity = Date.now();
    if (this.sleeping) void this.wake();
  }

  /** Call on every scroll event (throttled by the caller is fine, but not
   *  required — this is cheap). Feeds the "stay calm while actively
   *  scrolling" gate in `roll()`. */
  notifyScroll() {
    this.lastScroll = Date.now();
    this.scrollSettleHandled = false;
    this.notifyActivity();
  }

  /**
   * Call whenever the visitor has scrolled to a different zone. Doesn't
   * relocate immediately — that would just be re-implementing "position
   * mechanically tied to scroll" one level up. Just remembers that home has
   * moved; the next settled decision roll decides whether (and when) to
   * actually walk there.
   */
  notifyZoneChanged() {
    this.pendingRelocate = true;
  }

  /** Call when the cursor first comes near the character on screen. Rate
   *  limited internally — safe to call on every pointermove. */
  notifyCursorNear() {
    if (this.busy || this.sleeping || this.suspended) return;
    const now = Date.now();
    if (now - this.lastCursorNotice < CURSOR_NOTICE_COOLDOWN_MS) return;
    this.lastCursorNotice = now; // resets the cooldown regardless of the roll below
    if (Math.random() < CURSOR_NOTICE_CHANCE) void this.runFidget("looking_around");
  }

  /**
   * Per-frame tick — advances any in-flight walking leg or vertical settle.
   * Call from the host's own render loop. A no-op (single boolean check)
   * whenever nothing is moving, which is most of the time.
   */
  tick(dt: number) {
    let changed = false;

    if (this.verticalTween) {
      const t = this.verticalTween;
      t.elapsedMs += dt * 1000;
      const p = Math.min(1, t.elapsedMs / t.durationMs);
      this.y = t.fromY + (t.toY - t.fromY) * easeInOutCubic(p);
      changed = true;
      if (p >= 1) {
        this.verticalTween = null;
        t.resolve();
      }
    }

    if (this.leg) {
      const leg = this.leg;
      const distRemaining = leg.direction > 0 ? leg.toX - this.x : this.x - leg.toX;
      const brakingDist = (leg.speed * leg.speed) / (2 * DECEL_PX_S2);
      if (distRemaining <= brakingDist || distRemaining < ARRIVE_EPS_PX) {
        leg.speed = Math.max(0, leg.speed - DECEL_PX_S2 * dt);
      } else {
        leg.speed = Math.min(leg.maxSpeed, leg.speed + ACCEL_PX_S2 * dt);
      }
      this.x += leg.direction * leg.speed * dt;
      changed = true;
      const overshot = leg.direction > 0 ? this.x >= leg.toX : this.x <= leg.toX;
      if (overshot || (leg.speed <= 1 && distRemaining < ARRIVE_EPS_PX)) {
        this.x = leg.toX;
        this.leg = null;
        leg.resolve();
      }
    }

    if (changed) this.host.setPosition(this.x, this.y);
  }

  /** Whether a fidget/walk/sleep-wake is currently in flight. */
  isBusy() {
    return this.busy || this.sleeping;
  }

  /**
   * Re-anchors immediately to the current zone's home. Call after a layout
   * change (resize, browser zoom, breakpoint flip) invalidates whatever
   * geometry the last decision was based on — without this, a resize just
   * shifts what "home" *means* while the character stays at its old
   * literal pixel offset, which can now be somewhere invalid (over text,
   * outside the safety margin) relative to the reflowed page. A no-op
   * while a leg/fidget is already in flight, so it never yanks the
   * character out from under an animation that's already underway — the
   * next natural decision picks up the corrected geometry on its own.
   */
  resnapToZone() {
    if (this.busy || this.disposed) return;
    this.placeAtHome();
  }

  // --- internals -----------------------------------------------------------

  private placeAtHome() {
    const zone = this.host.getWalkZone();
    if (!zone) return;
    this.x = zone.homeX;
    this.y = zone.homeY;
    this.positioned = true;
    this.host.setPosition(this.x, this.y);
  }

  private clearRollTimer() {
    if (this.rollTimer) clearTimeout(this.rollTimer);
    this.rollTimer = null;
  }

  private scheduleNextRoll(delayOverrideMs?: number) {
    if (this.disposed) return;
    this.clearRollTimer();
    const delay = delayOverrideMs ?? ROLL_MIN_MS + Math.random() * (ROLL_MAX_MS - ROLL_MIN_MS);
    this.rollTimer = setTimeout(() => void this.roll(), delay);
  }

  private async roll() {
    if (this.disposed) return;
    if (this.busy || this.sleeping || this.suspended) {
      this.scheduleNextRoll();
      return;
    }
    const sinceScroll = Date.now() - this.lastScroll;
    if (sinceScroll < SCROLL_CALM_MS) {
      this.scheduleNextRoll(RELOCATE_RECHECK_MS);
      return;
    }

    if (this.pendingRelocate) {
      this.pendingRelocate = false;
      this.scrollSettleHandled = true;
      await this.relocateHome("zone");
      this.scheduleNextRoll();
      return;
    }

    // One-time "the visitor stopped scrolling — maybe go take a look
    // nearby" bonus, separate from (and on top of) the normal weighted
    // decision below — see SCROLL_SETTLE_MS's own comment.
    if (!this.scrollSettleHandled && sinceScroll >= SCROLL_SETTLE_MS) {
      this.scrollSettleHandled = true;
      if (Math.random() < SCROLL_SETTLE_EXPLORE_CHANCE) {
        await this.wander();
        this.scheduleNextRoll();
        return;
      }
    }

    await this.performAction();
    this.scheduleNextRoll();
  }

  private async performAction() {
    if (this.legsSinceHome >= LEGS_BEFORE_HOME_BIAS) {
      await this.relocateHome("wander");
      return;
    }

    const overdue = Date.now() - this.lastMoveAt >= WALK_GUARANTEE_MS;
    const kind = overdue ? "walk" : pickWeighted(DECISION_WEIGHTS);
    if (kind === "idle") return; // the quiet majority outcome — deliberately does nothing
    if (kind === "walk") {
      await this.wander();
      return;
    }
    const state = DECISION_STATE[kind];
    if (!(this.host.hasClip?.(state) ?? true)) return;
    await this.runFidget(state);
  }

  private maybeSpeak() {
    if (!this.host.onSpeak) return;
    const now = Date.now();
    if (now - this.lastSpeech < SPEECH_COOLDOWN_MS) return;
    if (Math.random() >= SPEECH_CHANCE) return;
    this.lastSpeech = now;
    const line = SPEECH_LINES[Math.floor(Math.random() * SPEECH_LINES.length)];
    this.host.onSpeak(line);
  }

  private async runFidget(state: CharacterState) {
    if (this.busy || this.disposed) return;
    this.busy = true;
    this.maybeSpeak();
    await this.host.playState(state, 0.4);
    if (!this.disposed) await this.host.playState(this.host.getRestState(), 0.5);
    this.busy = false;
  }

  /**
   * Picks one of the zone's named spots (never a raw random x — see
   * `WalkZone.spots`'s own comment for why) and walks there. Prefers a spot
   * other than wherever it last actually stopped, so a 2-3 spot zone reads
   * as "has a few places it goes" rather than a mechanical ping-pong
   * between the same two points every time.
   */
  private async wander() {
    if (this.busy || this.disposed) return;
    const zone = this.host.getWalkZone();
    if (!zone || zone.spots.length === 0) return;

    // Spots are already spaced apart by construction (see WalkZone.spots) —
    // the only extra filter needed here is "not the one I'm already
    // standing at", which "not the last one I moved to" (`lastSpotX`)
    // covers directly, since this.x always equals lastSpotX once a move
    // has actually completed. An earlier version *also* filtered by raw
    // distance from the current position, which — with spots spaced close
    // to that same threshold — ended up rejecting the *other* non-current
    // spot too, silently collapsing every wander into "go away, come home,
    // go away, come home": the exact ping-pong this is meant to avoid, just
    // relocated onto the home spot instead of a screen edge.
    const notLast = zone.spots.filter((s) => this.lastSpotX === null || Math.abs(s.x - this.lastSpotX) > 5);
    const options = notLast.length > 0 ? notLast : zone.spots;
    const spot = options[Math.floor(Math.random() * options.length)];
    if (Math.hypot(spot.x - this.x, spot.y - this.y) < ARRIVE_EPS_PX) return;

    // Home is just another spot in the list — landing on it here (the
    // "walk" decision naturally choosing to go home) resets the same
    // drift counter a forced return would, so the two paths don't fight
    // over what "just went home" means.
    const isHome = Math.abs(spot.x - zone.homeX) < 1 && Math.abs(spot.y - zone.homeY) < 1;
    this.legsSinceHome = isHome ? 0 : this.legsSinceHome + 1;
    await this.moveTo(spot.x, spot.y, { speak: !isHome });

    // "walk → arrive → idle → look around → pause → decide" — the look
    // around is a real, usually-but-not-always beat on arrival, not a
    // separate weighted roll; the *next* roll (already scheduled by the
    // caller) is the "pause → decide" part.
    if (!this.disposed && !isHome && Math.random() < 0.7) {
      await this.runFidget("looking_around");
    }
  }

  private async relocateHome(reason: "zone" | "wander") {
    if (this.busy || this.disposed) return;
    const zone = this.host.getWalkZone();
    if (!zone) return;
    this.legsSinceHome = 0;
    if (!this.positioned) {
      this.placeAtHome();
      return;
    }
    await this.moveTo(zone.homeX, zone.homeY, {
      speak: reason === "wander",
      arrivalState: reason === "zone" ? this.host.getArrivalState() : undefined,
    });
  }

  /**
   * Moves to (targetX, targetY), turning first if a horizontal move is
   * needed (never an instant reverse — always stop, turn, then walk),
   * playing `arrivalState` once if given, and settling back to the zone's
   * rest state. A pure vertical move (targetX already current — the
   * common case for a same-side zone change, since every zone on a side
   * shares one content edge) skips the turn/walk machinery entirely:
   * there's no walk cycle that reads as "walking straight up or down the
   * page", so it's a smooth settle instead of a faked sideways walk.
   */
  private async moveTo(
    targetX: number,
    targetY: number,
    opts: { speak: boolean; arrivalState?: CharacterState },
  ): Promise<void> {
    if (this.busy || this.disposed) return;
    this.busy = true;
    this.lastSpotX = targetX;
    try {
      const needsWalk = Math.abs(targetX - this.x) >= ARRIVE_EPS_PX;
      const needsVertical = Math.abs(targetY - this.y) >= ARRIVE_EPS_PX;
      if (!needsWalk && !needsVertical) return;
      this.lastMoveAt = Date.now();

      if (needsWalk) {
        const direction: FacingDirection = targetX < this.x ? "left" : "right";
        await this.host.turnTo(direction);
        if (this.disposed) return;
        const tasks: Promise<void>[] = [this.runLeg(targetX)];
        if (needsVertical) tasks.push(this.runVerticalTween(targetY, undefined));
        await Promise.all(tasks);
        if (this.disposed) return;
        await this.host.turnTo("forward");
      } else {
        await this.runVerticalTween(targetY, VERTICAL_SETTLE_MS);
      }
      if (this.disposed) return;
      if (opts.arrivalState) await this.host.playState(opts.arrivalState, 0.3);
      if (opts.speak) this.maybeSpeak();
      if (!this.disposed) await this.host.playState(this.host.getRestState(), 0.4);
    } finally {
      this.busy = false;
    }
  }

  private runLeg(targetX: number): Promise<void> {
    return new Promise((resolve) => {
      const running = Math.random() < RUN_CHANCE;
      this.host.startLoop(running ? "running" : "walking", 0.3);
      this.leg = {
        toX: targetX,
        direction: targetX >= this.x ? 1 : -1,
        speed: 0,
        maxSpeed: running ? RUN_MAX_SPEED : WALK_MAX_SPEED,
        resolve,
      };
    });
  }

  private runVerticalTween(targetY: number, durationMs = VERTICAL_SETTLE_MS): Promise<void> {
    return new Promise((resolve) => {
      this.verticalTween = {
        fromY: this.y,
        toY: targetY,
        elapsedMs: 0,
        durationMs,
        resolve,
      };
    });
  }

  private checkSleep() {
    if (this.disposed || this.sleeping || this.suspended || this.busy) return;
    if (Date.now() - this.lastActivity >= SLEEP_AFTER_MS) {
      this.sleeping = true;
      this.clearRollTimer();
      void this.host.playState("sleeping", 0.8);
    }
  }

  private async wake() {
    if (!this.sleeping || this.disposed) return;
    this.sleeping = false;
    this.busy = true;
    await this.host.playState("surprised", 0.3);
    if (!this.disposed) await this.host.playState(this.host.getRestState(), 0.4);
    this.busy = false;
    this.scheduleNextRoll();
  }
}
