import { Plus, Star } from "lucide-react";
import type { Member, TaskDetail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MultiCombobox } from "@/components/ui/combobox";
import { Tooltip } from "@/components/ui/tooltip";
import { useAssignTask } from "@/features/tasks/hooks";

export function TaskPeople({ task, members, editable }: { task: TaskDetail; members: Member[]; editable: boolean }) {
  const assign = useAssignTask(task);
  const ids = task.assignees.map((a) => a.userId);
  const primary = task.assignees.find((a) => a.isPrimary)?.userId ?? ids[0] ?? null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[12.5px] text-muted-foreground">Owners</h3>
        {editable ? (
          <MultiCombobox
            align="end"
            values={ids.map(String)}
            onChange={(next) => {
              const userIds = next.map(Number);
              const nextPrimary = userIds.includes(primary ?? -1) ? primary : (userIds[0] ?? null);
              assign.mutate({ userIds, primaryId: nextPrimary });
            }}
            searchPlaceholder="Find a person"
            options={members.map((m) => ({ value: String(m.userId), label: m.name, hint: m.role.name, keywords: m.email, icon: <Avatar name={m.name} color={m.avatarColor} size="xs" /> }))}
            trigger={
              <Button variant="ghost" size="sm">
                <Plus /> Assign
              </Button>
            }
          />
        ) : null}
      </div>
      {task.assignees.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">Nobody yet.</p>
      ) : (
        <ul className="space-y-1">
          {task.assignees.map((a) => (
            <li key={a.userId} className="flex items-center gap-2 text-[13px]">
              <Avatar name={a.name} color={a.avatarColor} size="sm" />
              <span className="flex-1 truncate">{a.name}</span>
              <Tooltip content={a.isPrimary ? "Primary owner" : "Make primary owner"}>
                <button
                  disabled={!editable || a.isPrimary}
                  onClick={() => assign.mutate({ userIds: ids, primaryId: a.userId })}
                  className={cn("rounded p-0.5", a.isPrimary ? "text-saffron" : "text-muted-foreground/50 hover:text-saffron")}
                  aria-label={a.isPrimary ? "Primary owner" : `Make ${a.name} primary owner`}
                >
                  <Star className={cn("size-4", a.isPrimary && "fill-saffron")} />
                </button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
