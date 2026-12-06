import type { GoalProgress, GoalStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export const statuses: { value: GoalStatus; label: string; variant: "fern" | "saffron" | "rose" | "default" }[] = [
  { value: "on_track", label: "On track", variant: "fern" },
  { value: "at_risk", label: "At risk", variant: "saffron" },
  { value: "off_track", label: "Off track", variant: "rose" },
  { value: "done", label: "Done", variant: "default" },
];

export function StatusBadge({ status }: { status: GoalStatus }) {
  const s = statuses.find((x) => x.value === status) ?? statuses[0];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function ProgressBar({ progress, color }: { progress: GoalProgress; color: string }) {
  return (
    <div className="space-y-1">
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full transition-[width]" style={{ width: `${Math.min(100, progress.percent)}%`, backgroundColor: color }} />
      </div>
      <p className="flex justify-between text-[11px] text-muted-foreground tabular">
        <span>{progress.doneTasks}/{progress.totalTasks} tasks, {progress.donePoints}/{progress.totalPoints} pts</span>
        <span className="font-medium text-foreground">{Math.round(progress.percent)}%</span>
      </p>
    </div>
  );
}
