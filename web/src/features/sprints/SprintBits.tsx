import type { Sprint, SprintStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

const looks: Record<SprintStatus, { label: string; variant: "default" | "fern" | "muted" }> = {
  active: { label: "Active", variant: "fern" },
  planned: { label: "Planned", variant: "default" },
  completed: { label: "Completed", variant: "muted" },
};

export function SprintStatusBadge({ status }: { status: SprintStatus }) {
  const look = looks[status];
  return <Badge variant={look.variant}>{look.label}</Badge>;
}

export function SprintProgress({ sprint }: { sprint: Sprint }) {
  const { totalTasks, doneTasks, totalPoints, donePoints } = sprint.progress;
  const percent = totalPoints > 0 ? (donePoints / totalPoints) * 100 : totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;

  return (
    <div className="space-y-1">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} />
      </div>
      <p className="flex justify-between text-[11.5px] tabular text-muted-foreground">
        <span>
          {doneTasks}/{totalTasks} tasks, {donePoints}/{totalPoints} pts
        </span>
        <span className="font-medium text-foreground">{Math.round(percent)}%</span>
      </p>
    </div>
  );
}
