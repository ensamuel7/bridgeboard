import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, CircleDot, Flag, Goal as GoalIcon, Hash, Timer } from "lucide-react";
import { formatShort } from "@/lib/dates";
import type { Board, Goal, Priority, Sprint, TaskDetail } from "@/lib/types";
import { Input } from "@/components/ui/input";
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
        <Select value={String(task.columnId)} disabled={!canMove} onValueChange={(v) => Number(v) !== task.columnId && onStatus(Number(v))}>
          <SelectTrigger className="h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(board.columns ?? []).map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} /> {c.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
        <Select value={task.sprintId ? String(task.sprintId) : NONE} disabled={!editable} onValueChange={(v) => onChange({ sprintId: v === NONE ? null : Number(v) })}>
          <SelectTrigger className="h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted">
            <SelectValue>
              {sprintLabel(sprints.find((sp) => sp.id === task.sprintId))}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Backlog</SelectItem>
            {sprints
              .filter((sp) => sp.status !== "completed" || sp.id === task.sprintId)
              .map((sp) => (
                <SelectItem key={sp.id} value={String(sp.id)}>
                  <span className="flex items-center gap-2">
                    {sp.name}
                    <span className="text-xs text-muted-foreground">{sp.status === "active" ? "Active" : `${formatShort(sp.startsOn)} to ${formatShort(sp.endsOn)}`}</span>
                  </span>
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </Row>
      <Row icon={<GoalIcon className="size-3.5" />} label="Goal">
        <Select value={task.goalId ? String(task.goalId) : NONE} disabled={!editable} onValueChange={(v) => onChange({ goalId: v === NONE ? null : Number(v) })}>
          <SelectTrigger className="h-8 w-full border-transparent bg-transparent shadow-none hover:bg-muted">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>No goal</SelectItem>
            {goals.map((g) => (
              <SelectItem key={g.id} value={String(g.id)}>
                {g.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
    </div>
  );
}

function sprintLabel(sprint: Sprint | undefined) {
  if (!sprint) return "Backlog";

  return (
    <span className="flex items-center gap-1.5">
      {sprint.name}
      {sprint.status === "active" ? <span className="size-1.5 rounded-full bg-fern" aria-label="Active sprint" /> : null}
    </span>
  );
}

interface PointsPickerProps {
  board: Board;
  value: number | null;
  editable: boolean;
  onChange: (points: number | null) => void;
}

// The board's scale as chips; a board that allows custom points also takes any whole number from 1 to 1000.
function PointsPicker({ board, value, editable, onChange }: PointsPickerProps) {
  const custom = value !== null && !board.pointScale.includes(value);
  const [draft, setDraft] = useState(custom ? String(value) : "");

  useEffect(() => setDraft(value !== null && !board.pointScale.includes(value) ? String(value) : ""), [value, board.pointScale]);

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
