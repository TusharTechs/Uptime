/**
 * Uptime resident — shared types.
 *
 * The state union below is almost exactly the clips baked into
 * `public/character.glb` — the one deliberate exception is `peek`, kept as a
 * forward declaration for a clip that doesn't exist yet (see below).
 * `base_pose` is the raw bind pose used only as a transient reference frame
 * (e.g. right after load, before the entrance sequence starts); it is never
 * scheduled as a "real" behavior. `turning_left`/`turning_right` are Mixamo
 * "Left/Right Turn 90" clips merged in on top of the original 11 — see
 * engine.ts's `turnTo`, which is the only thing that plays them.
 *
 * `peek` — reserved for a future "peek from behind a card, glance, retreat"
 * clip. Not wired into any behavior list yet (there's nothing to wire in:
 * no clip means no elaborate peek *behavior*, per design). It's declared
 * here so the day that clip is merged into the GLB, turning it on is just
 * adding it to a state list — `CharacterEngine.hasClip`/`playState` already
 * no-op gracefully for any state not present in whatever GLB is actually
 * loaded, so nothing needs to change to accommodate it being absent today.
 */
export type CharacterState =
  | "base_pose"
  | "idle"
  | "waving"
  | "looking_around"
  | "reacting"
  | "surprised"
  | "excited"
  | "sitting"
  | "sleeping"
  | "walking"
  | "running"
  | "turning_left"
  | "turning_right"
  | "peek";

export type ZoneSide = "left" | "right" | "center";

/**
 * One scroll-linked resting point on a page. `elementId` must match a real
 * `id` attribute already on the page (a section root) — the zone's vertical
 * anchor is that element's position in page flow, not a hand-tuned pixel
 * offset, so it survives content edits and different viewport heights.
 */
export interface CharacterZone {
  id: string;
  /** DOM id of the section this zone is anchored to. */
  elementId: string;
  /** Resting state once the character has arrived and settled. */
  restState: CharacterState;
  /** Which margin of the content column the character sits in for this zone. */
  side: ZoneSide;
  /** Optional one-off reaction played once when this zone first becomes active. */
  arrivalState?: CharacterState;
  /**
   * Where within this zone's element the character rests, as a fraction of
   * its total height (0 = element's own top edge, 1 = its bottom edge).
   * Overrides the device-size default in UptimeCharacter. Content is real
   * prose of unpredictable length, so this is deliberately per-zone and
   * hand-tuned against the actual page rather than one global constant —
   * pick a value that lands in genuine empty padding (a section's leading
   * gap, its trailing gap, or the border it shares with a neighbor), not
   * mid-paragraph.
   */
  anchorFraction?: number;
  /**
   * DOM id of the actual text-bearing content within this zone (the
   * width-constrained `dl`/prose/`ul`, not the full-width section wrapper).
   * On a wide viewport, the section wrapper's own far edge can be hundreds
   * of pixels past the last word of real content — resting or patrolling
   * all the way out there reads as loitering in a void the visitor never
   * looks at. Positioning (both the idle rest spot and the patrol corridor)
   * is anchored a fixed gap past *this* element's edge instead, so the
   * resident stays visually attached to the content it's supposedly
   * keeping company. Falls back to `elementId` when the zone's own element
   * already IS the constrained content box.
   */
  contentElementId?: string;
}

export interface CharacterEngineOptions {
  glbUrl: string;
  /** Adjusts light intensities for the site's light palette vs. dark palette. */
  isLightTheme: boolean;
  reducedMotion: boolean;
}

export type SpeechLine = string;
