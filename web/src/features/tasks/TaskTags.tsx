import { Plus } from "lucide-react";
import type { Tag, TaskDetail } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { MultiCombobox } from "@/components/ui/combobox";
import { TagPill } from "@/components/TagPill";
import { useTagTask } from "@/features/tasks/hooks";

export function TaskTags({ task, tags, editable }: { task: TaskDetail; tags: Tag[]; editable: boolean }) {
  const tag = useTagTask(task);
  const ids = task.tags.map((t) => t.id);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <h3 className="text-[12.5px] text-muted-foreground">Tags</h3>
        {editable && tags.length > 0 ? (
          <MultiCombobox
            align="end"
            values={ids.map(String)}
            onChange={(next) => tag.mutate(next.map(Number))}
            searchPlaceholder="Find a tag"
            options={tags.map((t) => ({ value: String(t.id), label: t.name, icon: <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: t.color }} /> }))}
            trigger={
              <Button variant="ghost" size="sm">
                <Plus /> Tag
              </Button>
            }
          />
        ) : null}
      </div>
      {task.tags.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">{tags.length === 0 ? "This team has no tags yet." : "No tags."}</p>
      ) : (
        <div className="flex flex-wrap gap-1">
          {task.tags.map((t) => (
            <TagPill key={t.id} tag={t} />
          ))}
        </div>
      )}
    </div>
  );
}
