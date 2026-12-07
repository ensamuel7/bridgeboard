import { Search, X } from "lucide-react";
import type { Member, Priority, Sprint, Tag, Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/ui/combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { priorities } from "@/components/PriorityIcon";

export interface BoardFilters {
  sprint: string;
  search: string;
  assignee: string;
  tag: string;
  priority: string;
}

export const noFilters: BoardFilters = { sprint: "all", search: "", assignee: "all", tag: "all", priority: "all" };

export function applyFilters(tasks: Task[], f: BoardFilters): Task[] {
  const needle = f.search.trim().toLowerCase();

  return tasks.filter(
    (t) =>
      (!needle || t.title.toLowerCase().includes(needle) || t.key.toLowerCase().includes(needle)) &&
      (f.assignee === "all" || (f.assignee === "none" ? t.assignees.length === 0 : t.assignees.some((a) => String(a.userId) === f.assignee))) &&
      (f.tag === "all" || t.tags.some((tag) => String(tag.id) === f.tag)) &&
      (f.priority === "all" || t.priority === (f.priority as Priority)) &&
      (f.sprint === "all" || (f.sprint === "backlog" ? t.sprintId === null : String(t.sprintId) === f.sprint)),
  );
}

interface FiltersBarProps {
  value: BoardFilters;
  onChange: (next: BoardFilters) => void;
  members: Member[];
  tags: Tag[];
  sprints: Sprint[];
}

function SprintToggle({ value, sprints, onChange }: { value: string; sprints: Sprint[]; onChange: (sprint: string) => void }) {
  const active = sprints.find((s) => s.status === "active");
  const segment = (key: string, label: string) => (
    <button
      key={key}
      title={key === "all" ? "Every task on the board" : key === "backlog" ? "Tasks in no sprint" : "Tasks in the active sprint"}
      onClick={() => onChange(key)}
      className={cn("h-6 whitespace-nowrap rounded-[5px] px-2.5 text-xs transition-colors pointer-coarse:h-8", value === key ? "bg-card font-medium text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
    >
      {label}
    </button>
  );

  return (
    <div className="flex shrink-0 items-center gap-1">
      <div className="flex h-7 items-center gap-0.5 rounded-md bg-muted p-0.5 pointer-coarse:h-9">
        {segment("all", "All")}
        {active ? segment(String(active.id), active.name) : null}
        {segment("backlog", "Backlog")}
      </div>
      {sprints.filter((s) => s.status === "planned").length > 0 ? (
        <Select value={["all", "backlog", String(active?.id)].includes(value) ? "" : value} onValueChange={onChange}>
          <SelectTrigger className="h-7 w-auto min-w-24 shrink-0 bg-background text-xs shadow-none">
            <SelectValue placeholder="Planned…" />
          </SelectTrigger>
          <SelectContent>
            {sprints.filter((s) => s.status === "planned").map((s) => (
              <SelectItem key={s.id} value={String(s.id)}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  );
}

export function FiltersBar({ value, onChange, members, tags, sprints }: FiltersBarProps) {
  const set = (key: keyof BoardFilters) => (next: string) => onChange({ ...value, [key]: next });
  const active = JSON.stringify(value) !== JSON.stringify(noFilters);

  return (
    <>
      <SprintToggle value={value.sprint} sprints={sprints} onChange={set("sprint")} />
      <span className="mx-1 h-4 w-px shrink-0 bg-border" />
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute top-[7px] left-2.5 size-3.5 text-muted-foreground" />
        <Input aria-label="Filter tasks by title or key" value={value.search} onChange={(e) => set("search")(e.target.value)} placeholder="Filter by title or key" className="h-7 w-56 bg-background pl-8 text-xs shadow-none" />
      </div>
      <Combobox
        aria-label="Assignee"
        className="h-7 w-auto min-w-32 shrink-0 bg-background text-xs shadow-none"
        value={value.assignee}
        onChange={set("assignee")}
        searchPlaceholder="Find a person"
        options={[{ value: "all", label: "Anyone" }, { value: "none", label: "Unassigned" }, ...members.map((m) => ({ value: String(m.userId), label: m.name, keywords: m.email }))]}
      />
      <Combobox
        aria-label="Tag"
        className="h-7 w-auto min-w-28 shrink-0 bg-background text-xs shadow-none"
        value={value.tag}
        onChange={set("tag")}
        searchPlaceholder="Find a tag"
        options={[{ value: "all", label: "Any tag" }, ...tags.map((t) => ({ value: String(t.id), label: t.name, icon: <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: t.color }} /> }))]}
      />
      <Select value={value.priority} onValueChange={set("priority")}>
        <SelectTrigger className="h-7 w-auto min-w-28 shrink-0 bg-background text-xs shadow-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any priority</SelectItem>
          {priorities.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {active ? (
        <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => onChange(noFilters)}>
          <X /> Clear
        </Button>
      ) : null}
    </>
  );
}
