import type { ComponentProps } from "react";
import { MessageSquare, Paperclip } from "lucide-react";
import { dueTone, formatLong, formatShort } from "@/lib/dates";
import type { Task } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { AvatarStack } from "@/components/AvatarStack";
import { PriorityIcon } from "@/components/PriorityIcon";

const dueStyles = { overdue: "text-rose", soon: "text-[#b86e00] dark:text-saffron", later: "" };

interface TaskCardProps extends ComponentProps<"div"> {
  task: Task;
  done?: boolean;
  dragging?: boolean;
}

function Meta({ task, done }: { task: Task; done?: boolean }) {
  const tone = done ? null : dueTone(task.dueOn);
  const loud = task.priority === "urgent" || task.priority === "high";

  return (
    <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-muted-foreground">
      {loud && !done ? (
        <Tooltip content={task.priority === "urgent" ? "Urgent priority" : "High priority"}>
          <span className="inline-flex">
            <PriorityIcon priority={task.priority} className="size-3" />
          </span>
        </Tooltip>
      ) : null}
      <span className="shrink-0 tabular">{task.key}</span>
      {task.dueOn ? (
        <Tooltip content={`Due ${formatLong(task.dueOn)}${tone === "overdue" ? ", overdue" : tone === "soon" ? ", due soon" : ""}`}>
          <span className={cn("shrink-0", tone && dueStyles[tone])}>{formatShort(task.dueOn)}</span>
        </Tooltip>
      ) : null}
      {task.commentCount > 0 ? (
        <Tooltip content={pluralize(task.commentCount, "comment")}>
          <span className="inline-flex shrink-0 items-center gap-0.5">
            <MessageSquare className="size-3" />
            {task.commentCount}
          </span>
        </Tooltip>
      ) : null}
      {task.attachmentCount > 0 ? (
        <Tooltip content={pluralize(task.attachmentCount, "file")}>
          <span className="inline-flex shrink-0 items-center gap-0.5">
            <Paperclip className="size-3" />
            {task.attachmentCount}
          </span>
        </Tooltip>
      ) : null}
    </div>
  );
}

export function TaskCard({ task, done, dragging, className, ...props }: TaskCardProps) {
  const pending = task.id < 0;

  return (
    <div
      className={cn(
        "group rounded-lg border bg-card px-3 py-2.5 text-left transition-[border-color,box-shadow] hover:border-input hover:shadow-[0_2px_8px_-2px_rgba(19,26,58,0.08)]",
        dragging && "rotate-[1deg] border-primary/50 shadow-xl",
        pending && "opacity-60",
        className,
      )}
      {...props}
    >
      <p className={cn("text-[13.5px] leading-snug font-medium text-foreground", done && "text-muted-foreground line-through decoration-muted-foreground/40")}>{task.title}</p>

      {task.tags.length > 0 ? (
        <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5">
          {task.tags.map((tag) => (
            <span key={tag.id} className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: tag.color }} />
              {tag.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-2 flex items-center gap-2">
        <Meta task={task} done={done} />
        <span className="flex-1" />
        {task.points !== null ? (
          <Tooltip content={`${pluralize(task.points, "point")} estimated`}>
            <span className="rounded px-1 text-[11px] font-medium tabular text-muted-foreground ring-1 ring-border">{task.points}</span>
          </Tooltip>
        ) : null}
        {task.assignees.length > 0 ? <AvatarStack people={task.assignees} /> : null}
      </div>
    </div>
  );
}
