import { useMemo } from "react";
import { Flag } from "lucide-react";
import { addDays, parseDate, toIsoDate } from "@/lib/dates";
import type { Goal, Sprint, Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { clickable } from "@/components/OpenHint";

export type CalendarMode = "month" | "week";

interface CalendarViewProps {
  mode: CalendarMode;
  days: Date[];
  month: number;
  tasks: Task[];
  goals: Goal[];
  sprints: Sprint[];
  colors: Map<number, string>;
  onTask: (task: Task) => void;
  onGoal: (goal: Goal) => void;
}

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_CHIPS = 3;

function byDay<T>(items: T[], dateOf: (item: T) => string | null) {
  const days = new Map<string, T[]>();

  for (const item of items) {
    const date = dateOf(item)?.slice(0, 10);
    if (date) days.set(date, [...(days.get(date) ?? []), item]);
  }

  return days;
}

function TaskChip({ task, color, onClick }: { task: Task; color: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={`Open ${task.key}: ${task.title}`}
      className={cn(
        "flex w-full items-center gap-1.5 truncate rounded-[5px] py-[3px] pr-1.5 pl-1 text-left text-[11.5px] leading-tight hover:bg-accent",
        clickable,
        "focus-visible:ring-offset-0",
        task.completedAt && "text-muted-foreground line-through decoration-muted-foreground/40",
      )}
    >
      <span className="h-3 w-[3px] shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="truncate">{task.title}</span>
    </button>
  );
}

function GoalMarker({ goal, onClick }: { goal: Goal; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={`Open goal: ${goal.title}`}
      className={cn("flex w-full items-center gap-1 truncate rounded-[5px] border px-1.5 py-[2px] text-left text-[11px] font-medium hover:bg-muted", clickable, "focus-visible:ring-offset-0")}
      style={{ borderColor: `${goal.color}66`, color: goal.color }}
    >
      <Flag className="size-3 shrink-0" style={{ fill: goal.color }} />
      <span className="truncate">{goal.title}</span>
    </button>
  );
}

interface Band {
  sprint: Sprint;
  start: number;
  span: number;
  lane: number;
}

// Which part of each sprint falls in a row of seven days, stacked into lanes so overlapping sprints never collide.
function bandsFor(week: Date[], sprints: Sprint[]): Band[] {
  const first = toIsoDate(week[0]);
  const last = toIsoDate(week[6]);
  const bands: Band[] = [];

  for (const sprint of sprints) {
    if (sprint.endsOn < first || sprint.startsOn > last) continue;

    const start = sprint.startsOn <= first ? 0 : week.findIndex((d) => toIsoDate(d) === sprint.startsOn);
    const end = sprint.endsOn >= last ? 6 : week.findIndex((d) => toIsoDate(d) === sprint.endsOn);
    const lane = bands.filter((b) => b.start <= end && b.start + b.span - 1 >= start).length;

    bands.push({ sprint, start, span: end - start + 1, lane });
  }

  return bands;
}

function SprintBands({ week, sprints, tall }: { week: Date[]; sprints: Sprint[]; tall: boolean }) {
  const bands = useMemo(() => bandsFor(week, sprints), [week, sprints]);

  if (bands.length === 0) return null;

  return (
    <div className={cn("pointer-events-none absolute inset-x-0 grid grid-cols-7 gap-y-0.5 px-1", tall ? "top-1.5" : "top-8")}>
      {bands.map((b) => (
        <div
          key={b.sprint.id}
          className={cn(
            "h-[18px] truncate rounded-[5px] px-2 text-[10.5px] leading-[18px] font-medium",
            b.sprint.status === "active" ? "bg-primary/12 text-primary" : "bg-muted text-muted-foreground",
          )}
          style={{ gridColumn: `${b.start + 1} / span ${b.span}`, gridRow: b.lane + 1 }}
          title={`${b.sprint.name}: ${b.sprint.startsOn} to ${b.sprint.endsOn}`}
        >
          {b.start === 0 || toIsoDate(week[b.start]) === b.sprint.startsOn ? b.sprint.name : ""}
        </div>
      ))}
    </div>
  );
}

function laneCount(week: Date[], sprints: Sprint[]) {
  return bandsFor(week, sprints).reduce((max, b) => Math.max(max, b.lane + 1), 0);
}

interface DayProps {
  day: Date;
  outside: boolean;
  limit: number;
  lanes: number;
  tasks: Task[];
  goals: Goal[];
  colors: Map<number, string>;
  onTask: (task: Task) => void;
  onGoal: (goal: Goal) => void;
  tall: boolean;
}

function Day({ day, outside, limit, lanes, tasks, goals, colors, onTask, onGoal, tall }: DayProps) {
  const today = toIsoDate(day) === toIsoDate(new Date());
  const shown = tasks.slice(0, limit);
  const hidden = tasks.slice(limit);
  const chip = (t: Task) => <TaskChip key={t.id} task={t} color={colors.get(t.boardId) ?? "#94a3b8"} onClick={() => onTask(t)} />;

  return (
    <div className={cn("relative flex flex-col border-r border-b border-border/70 p-1", tall ? "min-h-[28rem]" : "min-h-[7.5rem]", outside && "bg-muted/25")}>
      {tall ? (
        <span className="h-1" />
      ) : (
        <span
          className={cn(
            "mb-1 ml-0.5 flex size-6 items-center justify-center rounded-full text-[12px] tabular",
            today ? "bg-primary font-semibold text-primary-foreground" : outside ? "text-muted-foreground/50" : "text-muted-foreground",
          )}
        >
          {day.getDate()}
        </span>
      )}
      <div style={{ height: lanes * 20 }} className="shrink-0" />
      <div className="space-y-0.5">
        {goals.map((g) => (
          <GoalMarker key={`g${g.id}`} goal={g} onClick={() => onGoal(g)} />
        ))}
        {shown.map(chip)}
        {hidden.length > 0 ? (
          <Popover>
            <PopoverTrigger className="w-full rounded-[5px] px-1.5 py-[3px] text-left text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              +{hidden.length} more
            </PopoverTrigger>
            <PopoverContent className="w-60 space-y-0.5 p-1.5">
              <p className="px-1 pb-1 text-xs text-muted-foreground">{day.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
              {tasks.map(chip)}
            </PopoverContent>
          </Popover>
        ) : null}
      </div>
    </div>
  );
}

export function CalendarView({ mode, days, month, tasks, goals, sprints, colors, onTask, onGoal }: CalendarViewProps) {
  const tasksByDay = useMemo(() => byDay(tasks, (t) => t.dueOn), [tasks]);
  const goalsByDay = useMemo(() => byDay(goals, (g) => g.targetOn), [goals]);
  const weeks = useMemo(() => Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7)), [days]);
  const tall = mode === "week";

  return (
    <div className="min-w-[760px] overflow-hidden rounded-xl border-t border-l border-border/70 bg-card">
      <div className="grid grid-cols-7">
        {weekdays.map((d, i) => (
          <p key={d} className="border-r border-b border-border/70 px-2.5 py-2 text-[12px] text-muted-foreground">
            {d}
            {tall ? (
              <span
                className={cn(
                  "ml-1.5 inline-flex size-6 items-center justify-center rounded-full tabular",
                  toIsoDate(days[i]) === toIsoDate(new Date()) ? "bg-primary font-semibold text-primary-foreground" : "text-foreground",
                )}
              >
                {days[i].getDate()}
              </span>
            ) : null}
          </p>
        ))}
      </div>
      {weeks.map((week) => {
        const lanes = laneCount(week, sprints);

        return (
          <div key={toIsoDate(week[0])} className="relative grid grid-cols-7">
            {week.map((day) => {
              const iso = toIsoDate(day);
              return (
                <Day
                  key={iso}
                  day={day}
                  outside={mode === "month" && day.getMonth() !== month}
                  limit={tall ? 99 : MONTH_CHIPS}
                  lanes={lanes}
                  tasks={tasksByDay.get(iso) ?? []}
                  goals={goalsByDay.get(iso) ?? []}
                  colors={colors}
                  onTask={onTask}
                  onGoal={onGoal}
                  tall={tall}
                />
              );
            })}
            <SprintBands week={week} sprints={sprints} tall={tall} />
          </div>
        );
      })}
    </div>
  );
}

export function monthDays(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const end = addDays(last, 6 - ((last.getDay() + 6) % 7));
  const count = Math.round((parseDate(toIsoDate(end)).getTime() - parseDate(toIsoDate(start)).getTime()) / 86_400_000) + 1;

  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

export function weekDays(anchor: Date): Date[] {
  const start = addDays(anchor, -((anchor.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
