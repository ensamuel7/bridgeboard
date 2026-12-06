import type { Task } from "@/lib/types";

const GAP = 1024;

// The midpoint of the neighbours' positions, so a move writes only this task. With more tasks beyond those
// loaded, the loaded end is not the column's end, so it goes just after the last one.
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
