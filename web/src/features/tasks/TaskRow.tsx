import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { Board, Task } from "@/lib/types";
import { cn, stagger } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { AvatarStack } from "@/components/AvatarStack";
import { clickable, OpenHint } from "@/components/OpenHint";
import { PriorityIcon } from "@/components/PriorityIcon";

interface TaskRowProps {
  task: Task;
  board?: Board;
  // Something the row shows before the points, such as the due date when rows are grouped by board.
  meta?: ReactNode;
  index?: number;
  onOpen: () => void;
}

// A task as one compact line, for lists outside the board: My week, a goal.
export function TaskRow({ task, board, meta, index = 0, onOpen }: TaskRowProps) {
  const done = !!task.completedAt;
  const loud = task.priority === "urgent" || task.priority === "high";

  return (
    <li style={stagger(index)} className="animate-enter">
      <button onClick={onOpen} className={cn("flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left hover:bg-muted/60", clickable, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
        <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-full border", done ? "border-fern bg-fern text-white" : "border-input")}>
          {done ? <Check className="size-2.5" strokeWidth={3.5} /> : null}
        </span>
        <span className="hidden w-16 shrink-0 text-[12px] tabular text-muted-foreground sm:block">{task.key}</span>
        <span className={cn("min-w-0 flex-1 truncate text-[13.5px]", done && "text-muted-foreground line-through decoration-muted-foreground/40")}>{task.title}</span>
        {loud && !done ? (
          <Tooltip content={`${task.priority === "urgent" ? "Urgent" : "High"} priority`}>
            <span className="inline-flex">
              <PriorityIcon priority={task.priority} />
            </span>
          </Tooltip>
        ) : null}
        {board ? (
          <span className="hidden max-w-36 shrink-0 items-center gap-1.5 truncate text-[12px] text-muted-foreground md:inline-flex">
            <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: board.color }} />
            <span className="truncate">{board.name}</span>
          </span>
        ) : null}
        {meta}
        <span className="w-7 shrink-0 text-right text-[12px] tabular text-muted-foreground">{task.points ?? ""}</span>
        <span className="hidden w-14 shrink-0 justify-end sm:flex">
          <AvatarStack people={task.assignees} max={2} />
        </span>
        <OpenHint label="Open task" />
      </button>
    </li>
  );
}
