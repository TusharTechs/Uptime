import type { CharacterZone, ZoneSide } from "./types";

/**
 * Pure DOM-geometry helpers for computing where the resident is allowed to
 * stand and wander. No React, no three.js — just `getBoundingClientRect`
 * math — so it's easy to reason about (and re-test) independent of the
 * rendering/behavior layers that consume it.
 *
 * ARCHITECTURE — the "play lane": earlier versions bounded wandering by
 * insetting from the page's own layout wrapper (`wrapperRect.width -
 * safetyMargin`). That wrapper is a `flex-1` column with no `max-width` of
 * its own, so on a wide viewport it can be many hundreds of pixels wider
 * than the actual text content it holds — insetting from *its* edge still
 * leaves the character free to wander deep into space that reads as empty
 * to the visitor, even while staying nominally "inside the safety margin".
 *
 * The fix is to stop treating the page's outer layout box as the
 * character's world at all. `computePlayLane` derives the world directly
 * from the real content (`computeSharedEdges`) and the character's own
 * rendered size: a narrow lane immediately beside the text, sized off the
 * puppet's own width, not a viewport fraction. `SAFETY_MARGIN_*` still
 * exists, but only as a backstop clamp for the rare case where even that
 * small lane would run past the page's own edge (a narrow/mobile viewport
 * where content nearly fills the width) — it is no longer the primary
 * mechanism, and on any normal desktop width it never engages at all.
 *
 * COORDINATE SYSTEM — exactly one, throughout: everything (`WalkZone`'s
 * `homeX`/`minX`/`maxX`/`spots`, and the `puppetRef` transform that
 * `UptimeCharacter` writes) is in `wrapperRect`-relative pixels — the same
 * space `wrapperRect.left`/`.top` already anchor everything else to. There
 * is no second, lane-local origin and no compensating offset anywhere; the
 * lane (`PlayLane`) is consulted only to derive `minX`/`maxX`, and
 * separately to size a `clip-path` on a purely visual clipping element
 * (Layer 2 safety) — it never becomes a repositioned container that the
 * puppet's own transform would need to account for.
 */

export const SAFETY_MARGIN_DESKTOP = 64;
export const SAFETY_MARGIN_MOBILE = 40;

/** Fixed gap between the real content's edge and the lane's own inner
 *  edge — small on purpose, so the character reads as standing just past
 *  the text, not off in a separate empty region. */
const CONTENT_GAP_PX = 24;

/**
 * How wide the lane is allowed to be, expressed as a multiple of the
 * character's own rendered width — not a raw pixel count, and not a
 * viewport fraction. `puppetWidth * 1.8` gives roughly one body-width of
 * actual walking room beyond wherever the character enters the lane:
 * enough for 2-3 distinct spots (see `computeWalkZone`), not
 * enough to visibly separate from the content it's supposed to keep
 * company. Tune this if the character still reads as too far from content
 * — NOT by adding an unrelated cap elsewhere.
 */
const LANE_WIDTH_MULTIPLIER = 1.8;

/** A spot below this far from `home` isn't worth its own destination — it'd
 *  be indistinguishable from just standing at home. */
const MIN_SPOT_GAP_PX = 50;

export interface PlayLane {
  /** Ancestor-relative (same origin as the rect passed into
   *  `computePlayLane`) left edge of the lane. */
  left: number;
  width: number;
}

export interface WalkZone {
  /** `wrapperRect`-relative x of this zone's preferred rest spot — the
   *  exact value `puppetRef.style.transform`'s `translateX` should use, no
   *  offset of any kind. */
  homeX: number;
  /** `wrapperRect`-relative y of this zone's rest spot, computed fresh each
   *  call but meant to be read *once* per arrival, not every frame — see
   *  LivingBehavior's own comments on why continuous scroll-tracking was
   *  dropped. */
  homeY: number;
  /** Safe horizontal wander bounds, in the same `wrapperRect`-relative
   *  space as `homeX` — `[lane.left, lane.left + lane.width - puppetWidth]`
   *  after DOM-clearance validation. Still exposed for bounds-checking, but
   *  `spots` below is what LivingBehavior actually picks destinations
   *  from. */
  minX: number;
  maxX: number;
  /**
   * A small, fixed set of named places within [minX, maxX] the resident
   * can actually go stand — always includes home first. Picking from a
   * short list instead of any continuous random x is what makes movement
   * read as "going somewhere" instead of "wandering" — and it's what keeps
   * a narrow corridor from mathematically collapsing into a two-point
   * ping-pong (a uniform-random target in a tight range is, in practice,
   * almost always near one of the two ends, which is exactly the
   * walk-stop-reverse pattern this is meant to avoid). One entry (home
   * only) in a very tight zone, up to three in a roomy one.
   */
  spots: { x: number; y: number }[];
}

/**
 * One content edge per `side`, shared by every zone on that side of the
 * page — the widest-reaching one among them. A zone-to-zone move is meant
 * to read as a vertical-only relocation; that's only true if it can't also
 * shift the rest spot horizontally. Anchoring each zone independently to
 * its own content broke that (a `max-w-xl` zone sits closer in than a
 * `max-w-2xl` one), so every zone on the same side shares one edge instead.
 * Measures each zone's *container* box, not its rendered text — a short
 * paragraph in one zone would otherwise inherit whatever the longest text
 * in some *other* zone happens to reach.
 */
export function computeSharedEdges(zones: CharacterZone[]): Map<ZoneSide, number> {
  const edges = new Map<ZoneSide, number>();
  for (const zone of zones) {
    if (zone.side === "center") continue;
    const contentEl = document.getElementById(zone.contentElementId ?? zone.elementId);
    if (!contentEl) continue;
    const rect = contentEl.getBoundingClientRect();
    const edge = zone.side === "left" ? rect.left : rect.right;
    const prev = edges.get(zone.side);
    if (prev === undefined) edges.set(zone.side, edge);
    else edges.set(zone.side, zone.side === "left" ? Math.min(prev, edge) : Math.max(prev, edge));
  }
  return edges;
}

/**
 * The character's actual "world" for `side`: a narrow lane immediately
 * beside the real content, sized off the character's own footprint — see
 * this file's header comment for why that's the fix and the wrapper's own
 * box never was. Returns `ancestorRect`-relative coordinates (matching
 * whatever `position: relative`/`absolute` box the caller measures
 * everything else against).
 *
 * Two edges bound the far side: `preferredEdge` (inset by `safetyMargin`,
 * used whenever there's room) and `hardEdge` (the absolute viewport/wrapper
 * boundary, which is *never* crossed no matter what). Between the two — a
 * viewport narrow enough that content already reaches close to the safety
 * margin, but not so narrow it reaches the hard edge too — the lane simply
 * uses whatever the hard edge allows instead of the preferred one. Only in
 * the genuinely tight case (content within `minWidth` of the hard edge
 * itself) does the content gap shrink, and only by as much as needed to
 * still fit the character's minimum footprint inside that hard edge — it
 * never grows past `CONTENT_GAP_PX`, and the lane never crosses the hard
 * edge regardless of how little room is left. Returns `null` if `side` has
 * no measured content edge yet (e.g. a hydration race) — callers already
 * treat a null `WalkZone` as "nothing to do yet".
 */
export function computePlayLane(
  side: ZoneSide,
  sharedEdges: Map<ZoneSide, number>,
  ancestorRect: { left: number; right: number },
  puppetWidth: number,
  safetyMargin: number,
): PlayLane | null {
  if (side === "center") return null;
  const contentEdge = sharedEdges.get(side);
  if (contentEdge === undefined) return null;

  const minWidth = puppetWidth + 8; // always enough to actually stand in
  const desiredWidth = CONTENT_GAP_PX + puppetWidth * LANE_WIDTH_MULTIPLIER;
  const sign = side === "left" ? -1 : 1;
  const hardEdge = side === "left" ? ancestorRect.left : ancestorRect.right; // absolute backstop — never crossed, regardless of anything else
  const preferredEdge = hardEdge - sign * safetyMargin;

  const totalToHard = Math.max(0, sign * (hardEdge - contentEdge));
  const totalToPreferred = Math.max(0, sign * (preferredEdge - contentEdge));

  // The content gap shrinks — never grows — only as much as needed to
  // guarantee the character's minimum footprint fits within the absolute
  // viewport edge. On any normal desktop width there's ample room and this
  // never engages (gap stays at its full CONTENT_GAP_PX); it only kicks in
  // on a viewport narrow enough that content already reaches close to the
  // edge, and even then it never lets the lane cross that edge.
  const gap = Math.max(0, Math.min(CONTENT_GAP_PX, totalToHard - minWidth));
  const roomToHard = totalToHard - gap;
  const roomToPreferred = totalToPreferred - gap;
  const widthCeiling = roomToPreferred >= minWidth ? roomToPreferred : roomToHard;
  const width = Math.max(0, Math.min(desiredWidth, widthCeiling));

  const laneNearEdge = contentEdge + sign * gap; // the lane's edge closest to content
  const leftViewport = side === "left" ? laneNearEdge - width : laneNearEdge;
  return { left: leftViewport - ancestorRect.left, width };
}

/** Tags that read as "this is a line of real content", not a plain layout
 *  wrapper — used by `isPointClearOfText` to decide whether a prospective
 *  stopping point would sit on top of something the visitor is meant to
 *  read. */
const TEXTISH_TAGS = new Set([
  "P", "DT", "DD", "LI", "H1", "H2", "H3", "H4", "H5", "H6",
  "A", "SPAN", "STRONG", "EM", "LABEL", "BUTTON", "CODE",
]);

function hasOwnVisibleText(el: Element): boolean {
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim().length > 0) return true;
  }
  return false;
}

/** Whether the point at (clientX, clientY) is safe for the puppet to stand
 *  on — walks up a few ancestors from whatever's actually rendered there
 *  and flags it as unsafe if any of them is a text-bearing tag (or any
 *  plain element) that owns its own visible text, or an interactive
 *  control (button/link/input) it shouldn't stand on top of. Real DOM
 *  hit-testing rather than a hardcoded assumption about which rows are
 *  "empty". */
export function isPointClearOfText(clientX: number, clientY: number): boolean {
  let node = document.elementFromPoint(clientX, clientY) as Element | null;
  for (let depth = 0; depth < 4 && node && node.tagName !== "BODY"; depth++, node = node.parentElement) {
    if (hasOwnVisibleText(node)) return false;
    if (TEXTISH_TAGS.has(node.tagName)) return false;
  }
  return true;
}

/**
 * Computes the walk zone in `wrapperRect`-relative coordinates — the same
 * space `lane.left` is already expressed in (see `computePlayLane`) and the
 * same space the caller writes straight onto `puppetRef`'s transform. Home
 * sits right at the lane's own near edge, and the far bound is simply
 * however much of the lane's own — character-size-derived — width is left
 * after the puppet's own footprint. A light DOM-clearance check still runs
 * on the non-home candidate spots as a second, independent safety net (in
 * case something unrelated — a floating control, an unusual layout —
 * happens to sit inside the lane's small footprint), but it's no longer the
 * mechanism that *defines* how far the lane reaches; the lane's own size
 * already keeps it off real content by construction.
 */
export function computeWalkZone(
  zone: CharacterZone,
  wrapperRect: { left: number; top: number; width: number },
  lane: PlayLane | null,
  puppetWidth: number,
  puppetHeight: number,
  homeY: number,
): WalkZone {
  if (zone.side === "center" || !lane) {
    const x = zone.side === "center" ? wrapperRect.width / 2 - puppetWidth / 2 : 0;
    return { homeX: x, homeY, minX: x, maxX: x, spots: [{ x, y: homeY }] };
  }

  const homeX = lane.left;
  const maxX = lane.left + Math.max(0, lane.width - puppetWidth);

  const isSpotClear = (x: number): boolean => {
    const clientX = wrapperRect.left + x + puppetWidth / 2;
    const yTop = wrapperRect.top + homeY + 6;
    const yMid = wrapperRect.top + homeY + puppetHeight / 2;
    const yBottom = wrapperRect.top + homeY + puppetHeight - 6;
    return [yTop, yMid, yBottom].every((cy) => isPointClearOfText(clientX, cy));
  };

  const candidates: number[] = [];
  if (maxX - homeX >= MIN_SPOT_GAP_PX * 2) {
    candidates.push(homeX + (maxX - homeX) * 0.55, maxX);
  } else if (maxX - homeX >= MIN_SPOT_GAP_PX) {
    candidates.push(maxX);
  }

  const spots: { x: number; y: number }[] = [{ x: homeX, y: homeY }];
  for (const x of candidates) {
    if (isSpotClear(x)) spots.push({ x, y: homeY });
  }

  return { homeX, homeY, minX: homeX, maxX, spots };
}
