import type { CharacterZone } from "@/lib/character/types";

/**
 * Scroll-linked resting points for the Uptime resident on /self. Kept next
 * to the page it configures rather than in a shared file — other routes
 * will define their own zone lists the same way once the character is
 * extended past /self, without this file growing into a cross-page config.
 *
 * `side` is always "right" here because every block on this page is a
 * left-aligned text column (dl, prose, or a border-l list) with no left
 * margin at all — resting there keeps the idle/sitting/excited poses off
 * to the side. `anchorFraction` per zone was picked by rendering the real
 * page and checking screenshots, not guessed: identity rests low in its own
 * block (empty bottom padding after the last field row); narrative and
 * build log rest right at their own top edge, i.e. straddling the border
 * they share with the block above.
 *
 * That border/whitespace row has no real text at *any* x position along
 * it — text sits in the rows above and below, never on the row itself —
 * so the patrol logic in UptimeCharacter can walk this row rather than
 * only the sliver of margin beside the text column. But "can" isn't
 * "should walk all the way to the page's outer edge": `contentElementId`
 * anchors both the idle rest spot and the patrol corridor a fixed gap past
 * the real content instead of the much farther section-wrapper edge, so
 * the resident stays visually attached to something on wide viewports
 * instead of parking in the empty gutter out past it.
 */
export const selfCharacterZones: CharacterZone[] = [
  {
    id: "identity",
    elementId: "self-identity",
    restState: "idle",
    side: "right",
    anchorFraction: 0.85,
    contentElementId: "self-identity-content",
  },
  {
    id: "narrative",
    elementId: "self-narrative",
    restState: "sitting",
    side: "right",
    arrivalState: "reacting",
    anchorFraction: 0.02,
    contentElementId: "self-narrative",
  },
  {
    id: "buildlog",
    elementId: "self-buildlog",
    restState: "excited",
    side: "right",
    arrivalState: "surprised",
    anchorFraction: 0.02,
    contentElementId: "self-buildlog-content",
  },
];
