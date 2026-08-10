import type { ArchitectureNode, NodeDiff } from "./types";

/**
 * Compares two node sets by key. Used two ways: (1) when a constraint dial
 * changes, diffing the new generation against the one just replaced, and
 * (2) when a self-referential build diffs against a generic baseline. Same
 * function either way — a diff doesn't care whether the baseline is "a
 * moment ago" or "what a generic answer would have said."
 */
export function diffArchitectures(
  prev: ArchitectureNode[] | null,
  next: ArchitectureNode[]
): NodeDiff[] {
  if (!prev) return next.map((n) => ({ key: n.key, label: n.label, change: "unchanged" }));

  const prevByKey = new Map(prev.map((n) => [n.key, n]));
  const diffs: NodeDiff[] = [];

  for (const node of next) {
    const before = prevByKey.get(node.key);
    if (!before) {
      diffs.push({ key: node.key, label: node.label, change: "added", reason: node.why });
      continue;
    }
    if (before.included !== node.included) {
      diffs.push({
        key: node.key,
        label: node.label,
        change: node.included ? "added" : "removed",
        reason: node.included ? node.why : before.why,
      });
      continue;
    }
    if (before.choice !== node.choice) {
      diffs.push({
        key: node.key,
        label: node.label,
        change: "changed",
        reason: node.choice ?? node.why,
      });
      continue;
    }
    diffs.push({ key: node.key, label: node.label, change: "unchanged" });
  }

  return diffs;
}

export function hasRealChanges(diff: NodeDiff[] | undefined): boolean {
  return !!diff && diff.some((d) => d.change !== "unchanged");
}
