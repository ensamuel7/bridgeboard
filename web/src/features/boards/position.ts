import type { Task } from "@/lib/types";

const GAP = 1024;

// A task sits between its neighbours at the midpoint of their positions, so a move rewrites only that task.
export function positionAt(column: Task[], index: number): number {
  const before = column[index - 1]?.position;
  const after = column[index]?.position;

  if (before === undefined && after === undefined) return GAP;
  if (before === undefined) return after! / 2;
  if (after === undefined) return before + GAP;

  return (before + after) / 2;
}

export function sortByPosition(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.position - b.position || a.id - b.id);
}
