import { Plus } from "lucide-react";
import type { Tag, TaskDetail } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="sm">
                <Plus /> Tag
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="max-h-72 w-52 overflow-y-auto">
              {tags.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted">
                  <Checkbox
                    checked={ids.includes(t.id)}
                    onCheckedChange={(on) => tag.mutate(on ? [...ids, t.id] : ids.filter((id) => id !== t.id))}
                  />
                  <TagPill tag={t} />
                </label>
              ))}
            </PopoverContent>
          </Popover>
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
