import type { Task } from "@/lib/types";

const GAP = 1024;

// A task sits between its neighbours at the midpoint of their positions, so a move writes only that task. When the column has
// more tasks beyond those loaded, the end of the loaded ones is not the end of the column, so it goes just after the last one.
export function positionAt(column: Task[], index: number, hasMore = false): number {
  const before = column[index - 1]?.position;
  const after = column[index]?.position;

  if (before === undefined && after === undefined) return GAP;
  if (before === undefined) return after! / 2;
  if (after === undefined) return hasMore ? before + 1e-4 : before + GAP;

  return (before + after) / 2;
}

export function sortByPosition(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.position - b.position || a.id - b.id);
}
