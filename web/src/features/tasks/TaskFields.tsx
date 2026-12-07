import { useState, type ReactNode } from "react";
import { CalendarDays, CircleDot, Flag, Goal as GoalIcon, Hash, Timer } from "lucide-react";
import { formatShort } from "@/lib/dates";
import type { Board, Goal, Priority, Sprint, TaskDetail } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Combobox } from "@/components/ui/combobox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PriorityIcon, priorities } from "@/components/PriorityIcon";
import type { TaskChanges } from "@/lib/api";

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-2">
      <span className="flex h-8 items-center gap-2 text-[12.5px] text-muted-foreground">
        {icon}
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const NONE = "none";

interface TaskFieldsProps {
  task: TaskDetail;
  board: Board;
  goals: Goal[];
  sprints: Sprint[];
  editable: boolean;
  canMove: boolean;
  onChange: (changes: TaskChanges) => void;
  onStatus: (columnId: number) => void;
}

export function TaskFields({ task, board, goals, sprints, editable, canMove, onChange, onStatus }: TaskFieldsProps) {
  return (
    <div className="grid gap-1">
      <Row icon={<CircleDot className="size-3.5" />} label="Status">
        <Combobox
          aria-label="Status"
          className={"h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted"}
          disabled={!canMove}
          value={String(task.columnId)}
          onChange={(v) => Number(v) !== task.columnId && onStatus(Number(v))}
          searchPlaceholder="Move to…"
          options={(board.columns ?? []).map((c) => ({ value: String(c.id), label: c.name, icon: <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} /> }))}
        />
      </Row>
      <Row icon={<Flag className="size-3.5" />} label="Priority">
        <Select value={task.priority} disabled={!editable} onValueChange={(v) => onChange({ priority: v as Priority })}>
          <SelectTrigger className="h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {priorities.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                <span className="flex items-center gap-2">
                  <PriorityIcon priority={p.value} /> {p.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
      <Row icon={<Hash className="size-3.5" />} label="Points">
        <PointsPicker board={board} value={task.points} editable={editable} onChange={(points) => onChange({ points })} />
      </Row>
      <Row icon={<CalendarDays className="size-3.5" />} label="Due">
        <Input type="date" disabled={!editable} value={task.dueOn ?? ""} onChange={(e) => onChange({ dueOn: e.target.value || null })} className="h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted" />
      </Row>
      <Row icon={<Timer className="size-3.5" />} label="Sprint">
        <Combobox
          aria-label="Sprint"
          className={"h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted"}
          disabled={!editable}
          value={task.sprintId ? String(task.sprintId) : NONE}
          onChange={(v) => onChange({ sprintId: v === NONE ? null : Number(v) })}
          searchPlaceholder="Find a sprint"
          options={[
            { value: NONE, label: "Backlog", hint: "no sprint" },
            ...sprints
              .filter((sp) => sp.status !== "completed" || sp.id === task.sprintId)
              .map((sp) => ({
                value: String(sp.id),
                label: sp.name,
                icon: sp.status === "active" ? <span title="The active sprint" className="size-1.5 shrink-0 rounded-full bg-fern" /> : undefined,
                hint: sp.status === "active" ? "Active" : `${formatShort(sp.startsOn)} to ${formatShort(sp.endsOn)}`,
              })),
          ]}
        />
      </Row>
      <Row icon={<GoalIcon className="size-3.5" />} label="Goal">
        <Combobox
          aria-label="Goal"
          className={"h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted"}
          disabled={!editable}
          value={task.goalId ? String(task.goalId) : NONE}
          onChange={(v) => onChange({ goalId: v === NONE ? null : Number(v) })}
          searchPlaceholder="Find a goal"
          options={[{ value: NONE, label: "No goal" }, ...goals.map((g) => ({ value: String(g.id), label: g.title, icon: <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: g.color }} /> }))]}
        />
      </Row>
    </div>
  );
}

interface PointsPickerProps {
  board: Board;
  value: number | null;
  editable: boolean;
  onChange: (points: number | null) => void;
}

// A board that allows custom points also takes any whole number from 1 to 1000.
function PointsPicker({ board, value, editable, onChange }: PointsPickerProps) {
  const custom = value !== null && !board.pointScale.includes(value);
  const shownDraft = custom ? String(value) : "";
  const [draft, setDraft] = useState(shownDraft);
  const [synced, setSynced] = useState(shownDraft);

  if (shownDraft !== synced) {
    setSynced(shownDraft);
    setDraft(shownDraft);
  }

  const commit = () => {
    const n = Math.round(Number(draft));

    if (!draft.trim()) {
      if (custom) onChange(null);
      return;
    }

    if (n >= 1 && n <= 1000 && n !== value) onChange(n);
  };

  return (
    <div className="flex flex-wrap items-center gap-1 py-1">
      {board.pointScale.map((points) => (
        <button
          key={points}
          title={value === points ? "Click again to clear the estimate" : `Estimate ${points} points`}
          disabled={!editable}
          onClick={() => onChange(value === points ? null : points)}
          className={
            value === points
              ? "h-6 min-w-6 rounded-md bg-foreground px-1.5 text-xs font-semibold tabular text-background"
              : "h-6 min-w-6 rounded-md border bg-card px-1.5 text-xs tabular text-muted-foreground transition-colors hover:border-input hover:text-foreground disabled:opacity-60"
          }
        >
          {points}
        </button>
      ))}
      {board.allowCustomPoints ? (
        <Input
          type="number"
          min={1}
          max={1000}
          disabled={!editable}
          value={draft}
          placeholder="Other"
          aria-label="Custom points"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={custom ? "h-6 w-16 border-foreground px-1.5 text-xs tabular" : "h-6 w-16 px-1.5 text-xs tabular"}
        />
      ) : null}
    </div>
  );
}
