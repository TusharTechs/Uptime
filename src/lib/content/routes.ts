/**
 * The directory. This single source of truth drives the DirectoryRail,
 * the MobileNav sheet, the CommandPalette's jump-to list, and breadcrumb
 * labels in TopBar — so adding a route later (or renaming a label) is a
 * one-line change, not a hunt across five components.
 */
export interface DirectoryEntry {
  slug: string;
  path: string;
  label: string;
  /** Plain-language gloss shown alongside `label` everywhere the directory
   *  renders — the comprehension layer on top of the system name (brief:
   *  "Self should clearly communicate About Me," etc). Always visible, never
   *  hover-only — the system name stays the primary identity, this is what
   *  keeps it from ever being the only explanation. */
  plainLabel: string;
  description: string;
  status: "ready" | "dormant";
}

export const directory: DirectoryEntry[] = [
  {
    slug: "self",
    path: "/self",
    label: "Self",
    plainLabel: "About",
    description: "Who built this, and why.",
    status: "ready",
  },
  {
    slug: "capabilities",
    path: "/capabilities",
    label: "Capabilities",
    plainLabel: "Skills",
    description: "What the system can actually do.",
    status: "ready",
  },
  {
    slug: "systems",
    path: "/systems",
    label: "Systems",
    plainLabel: "Work",
    description: "Real things that have shipped.",
    status: "ready",
  },
  {
    slug: "history",
    path: "/history",
    label: "History",
    plainLabel: "Experience",
    description: "How this system got here.",
    status: "ready",
  },
  {
    slug: "engine",
    path: "/engine",
    label: "Engine",
    plainLabel: "Interactive Demo",
    description: "Give it a problem. Watch it think.",
    status: "ready",
  },
  {
    slug: "lab",
    path: "/lab",
    label: "Lab",
    plainLabel: "Experiments",
    description: "What I can make you experience.",
    status: "ready",
  },
  {
    slug: "channel",
    path: "/channel",
    label: "Channel",
    plainLabel: "Contact",
    description: "Start a conversation.",
    status: "ready",
  },
];

export function findEntryByPath(pathname: string): DirectoryEntry | undefined {
  return directory.find(
    (entry) => pathname === entry.path || pathname.startsWith(`${entry.path}/`)
  );
}
