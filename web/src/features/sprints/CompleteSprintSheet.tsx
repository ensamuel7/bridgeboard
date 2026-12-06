import { useEffect, useState } from "react";
import { formatShort } from "@/lib/dates";
import type { Sprint } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { useCompleteSprint } from "@/features/sprints/hooks";
import { SprintProgress } from "@/features/sprints/SprintBits";

interface CompleteSprintSheetProps {
  team: number;
  sprint: Sprint;
  planned: Sprint[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Choice({ selected, onSelect, title, detail }: { selected: boolean; onSelect: () => void; title: string; detail: string }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn("w-full rounded-lg border px-3 py-2.5 text-left transition-colors", selected ? "border-primary bg-accent" : "hover:border-input hover:bg-muted/50")}
    >
      <p className="text-[13px] font-medium">{title}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </button>
  );
}

export function CompleteSprintSheet({ team, sprint, planned, open, onOpenChange }: CompleteSprintSheetProps) {
  const complete = useCompleteSprint(team, sprint);
  const [moveTo, setMoveTo] = useState<number | null>(planned[0]?.id ?? null);
  const unfinished = sprint.progress.totalTasks - sprint.progress.doneTasks;

  useEffect(() => {
    if (open) setMoveTo(planned[0]?.id ?? null);
  }, [open, planned]);

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Complete ${sprint.name}`}
      description={unfinished > 0 ? `${pluralize(unfinished, "task")} aren't done yet. Choose where they go.` : "Every task in it is done."}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={complete.isPending} onClick={() => complete.mutate(moveTo, { onSuccess: () => onOpenChange(false) })}>
            Complete sprint
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <SprintProgress sprint={sprint} />
        {unfinished > 0 ? (
          <div className="space-y-2">
            {planned.map((next) => (
              <Choice
                key={next.id}
                selected={moveTo === next.id}
                onSelect={() => setMoveTo(next.id)}
                title={`Move to ${next.name}`}
                detail={`${formatShort(next.startsOn)} to ${formatShort(next.endsOn)}`}
              />
            ))}
            <Choice selected={moveTo === null} onSelect={() => setMoveTo(null)} title="Move to the backlog" detail="Plan them into a sprint later" />
          </div>
        ) : null}
      </div>
    </FormSheet>
  );
}
