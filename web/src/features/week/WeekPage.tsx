import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { CalendarRange, Check, CheckCircle2, Timer } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, formatShort, parseDate, toIsoDate } from "@/lib/dates";
import { keys } from "@/lib/keys";
import type { Board, Sprint, Task, Week } from "@/lib/types";
import { cn, pluralize, stagger } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { AvatarStack } from "@/components/AvatarStack";
import { EmptyState } from "@/components/EmptyState";
import { Page, PageBody } from "@/components/Page";
import { PageHeader } from "@/components/PageHeader";
import { PriorityIcon } from "@/components/PriorityIcon";
import { PageLoading } from "@/components/Spinner";
import { ProgressRing, StatCard, StatRow } from "@/components/StatCard";
import { useBoards } from "@/features/boards/hooks";
import { activeSprint, useSprints } from "@/features/sprints/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";

type Which = "this" | "next";
type Grouping = "day" | "board";

interface Group {
  key: string;
  title: string;
  hint?: string;
  tone?: "today" | "overdue";
  color?: string;
  tasks: Task[];
}

const GROUPING_KEY = "bridgeboard.week.grouping";

function savedGrouping(): Grouping {
  try {
    return localStorage.getItem(GROUPING_KEY) === "board" ? "board" : "day";
  } catch {
    return "day";
  }
}

const today = () => toIsoDate(new Date());
const open = (t: Task) => !t.completedAt;
const dayName = new Intl.DateTimeFormat(undefined, { weekday: "long" });

function byDay(week: Week): Group[] {
  const start = parseDate(week.start);
  const now = today();
  const overdue = week.tasks.filter((t) => open(t) && t.dueOn && t.dueOn < week.start);
  const groups: Group[] = overdue.length ? [{ key: "overdue", title: "Overdue", tone: "overdue", tasks: overdue }] : [];

  for (let i = 0; i < 7; i++) {
    const date = toIsoDate(addDays(start, i));
    const tasks = week.tasks.filter((t) => t.dueOn === date);
    const isToday = date === now;

    if (tasks.length || isToday) {
      groups.push({ key: date, title: isToday ? "Today" : dayName.format(parseDate(date)), hint: formatShort(date), tone: isToday ? "today" : undefined, tasks });
    }
  }

  const placed = new Set(groups.flatMap((g) => g.tasks.map((t) => t.id)));
  const rest = week.tasks.filter((t) => !placed.has(t.id));

  if (rest.length) groups.push({ key: "sprint", title: "In the sprint", hint: "not due this week", tasks: rest });
  return groups;
}

function byBoard(week: Week, boards: Board[]): Group[] {
  const groups = new Map<number, Task[]>();

  for (const task of week.tasks) groups.set(task.boardId, [...(groups.get(task.boardId) ?? []), task]);

  return [...groups.entries()].map(([id, tasks]) => {
    const board = boards.find((b) => b.id === id);
    return { key: String(id), title: board?.name ?? "Board", color: board?.color, tasks: tasks.sort((a, b) => (a.dueOn ?? "9").localeCompare(b.dueOn ?? "9")) };
  });
}

function dueLabel(task: Task) {
  if (!task.dueOn) return null;

  const late = open(task) && task.dueOn < today();
  return <span className={cn("w-14 shrink-0 text-right text-[12px] tabular", late ? "text-rose" : "text-muted-foreground")}>{task.dueOn === today() ? "Today" : formatShort(task.dueOn)}</span>;
}

function TaskRow({ task, board, grouping, onOpen, index }: { task: Task; board?: Board; grouping: Grouping; onOpen: () => void; index: number }) {
  const done = !!task.completedAt;
  const loud = task.priority === "urgent" || task.priority === "high";

  return (
    <li style={stagger(index)} className="animate-enter">
      <button onClick={onOpen} className="group flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-muted/60">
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
        {grouping === "day" && board ? (
          <span className="hidden max-w-36 shrink-0 items-center gap-1.5 truncate text-[12px] text-muted-foreground md:inline-flex">
            <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: board.color }} />
            <span className="truncate">{board.name}</span>
          </span>
        ) : null}
        {grouping === "board" ? dueLabel(task) : null}
        <span className="w-7 shrink-0 text-right text-[12px] tabular text-muted-foreground">{task.points ?? ""}</span>
        <span className="hidden w-14 shrink-0 justify-end sm:flex">
          <AvatarStack people={task.assignees} max={2} />
        </span>
      </button>
    </li>
  );
}

function GroupBlock({ group, boards, grouping, onOpen }: { group: Group; boards: Board[]; grouping: Grouping; onOpen: (t: Task) => void }) {
  const points = group.tasks.reduce((n, t) => n + (t.points ?? 0), 0);
  const done = group.tasks.filter((t) => t.completedAt).length;

  return (
    <section className={cn("overflow-hidden rounded-xl border bg-card", group.tone === "today" && "border-primary/40 ring-1 ring-primary/15")}>
      <header className={cn("flex items-center gap-2.5 border-b px-4 py-2.5", group.tone === "today" && "bg-accent/60", group.tone === "overdue" && "bg-rose-soft/50")}>
        {group.color ? <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: group.color }} /> : null}
        <h2 className={cn("text-[13.5px] font-semibold", group.tone === "today" && "text-primary", group.tone === "overdue" && "text-rose")}>{group.title}</h2>
        {group.hint ? <span className="text-[12.5px] text-muted-foreground">{group.hint}</span> : null}
        <span className="flex-1" />
        <span className="text-[12px] tabular text-muted-foreground">
          {group.tasks.length ? `${done}/${group.tasks.length} done${points ? `, ${points} pts` : ""}` : ""}
        </span>
      </header>
      {group.tasks.length === 0 ? (
        <p className="px-4 py-3 text-[13px] text-muted-foreground">Nothing due today. A good day to get ahead on the rest of the week.</p>
      ) : (
        <ul className="divide-y">
          {group.tasks.map((task, i) => (
            <TaskRow key={task.id} task={task} index={i} board={boards.find((b) => b.id === task.boardId)} grouping={grouping} onOpen={() => onOpen(task)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function sprintDaysLeft(sprint: Sprint) {
  return Math.max(0, Math.round((parseDate(sprint.endsOn).getTime() - parseDate(today()).getTime()) / 86_400_000) + 1);
}

function Summary({ week, which, capacity, sprint }: { week: Week; which: Which; capacity: number; sprint?: Sprint }) {
  const now = today();
  const dueToday = week.tasks.filter((t) => open(t) && t.dueOn === now).length;
  const overdue = week.tasks.filter((t) => open(t) && t.dueOn && t.dueOn < now).length;
  const dueInWeek = week.tasks.filter((t) => open(t) && t.dueOn && t.dueOn >= week.start && t.dueOn <= week.end).length;
  const { planned, done } = week.points;
  const sprintPercent = sprint && sprint.progress.totalPoints > 0 ? Math.round((sprint.progress.donePoints / sprint.progress.totalPoints) * 100) : 0;

  return (
    <StatRow className="lg:grid-cols-4">
      <StatCard
        label="Points this week"
        value={`${done} / ${planned}`}
        hint={capacity ? (planned > capacity ? `${planned - capacity} over capacity of ${capacity}` : `capacity ${capacity}`) : "done of planned"}
        tone={capacity && planned > capacity ? "warn" : "default"}
        visual={<ProgressRing value={done} total={planned} size={52} />}
        tooltip="Points done against points planned for you this week"
      />
      {which === "this" ? (
        <StatCard
          label="Due today"
          value={dueToday}
          hint={overdue ? `${overdue} overdue` : "nothing overdue"}
          tone={overdue ? "bad" : dueToday ? "warn" : "good"}
          tooltip="Open tasks due today, and how many are already late"
        />
      ) : (
        <StatCard label="Due next week" value={dueInWeek} hint="open tasks with a due date" />
      )}
      <StatCard label={which === "this" ? "Due this week" : "Tasks planned"} value={which === "this" ? dueInWeek : week.tasks.length} hint={pluralize(week.tasks.length, "task") + " in view"} />
      <StatCard
        label={sprint ? sprint.name : "Sprint"}
        value={sprint ? `${sprintPercent}%` : "None active"}
        hint={sprint ? `${pluralize(sprintDaysLeft(sprint), "day")} left${sprint.goal ? `, ${sprint.goal}` : ""}` : "Plan one on the Sprints page"}
        visual={<Timer className="size-5 shrink-0 text-primary" />}
        tooltip={sprint?.goal || "The team's active sprint"}
      />
    </StatRow>
  );
}

export function WeekPage() {
  const [which, setWhich] = useState<Which>("this");
  const [grouping, setGrouping] = useState<Grouping>(savedGrouping);
  const { data: week, isLoading } = useQuery({ queryKey: keys.week(which), queryFn: () => api.me.week(which) });
  const team = useTeamId();
  const { data: boards = [] } = useBoards(team);
  const { data: sprints = [] } = useSprints(team);
  const navigate = useNavigate();
  const sprint = activeSprint(sprints);
  const involved = new Set(week?.tasks.map((t) => t.boardId));
  const capacity = Math.max(0, ...boards.filter((b) => involved.has(b.id)).map((b) => b.weeklyCapacity));
  const groups = useMemo(() => (week ? (grouping === "day" ? byDay(week) : byBoard(week, boards)) : []), [week, grouping, boards]);

  const regroup = (next: Grouping) => {
    setGrouping(next);

    try {
      localStorage.setItem(GROUPING_KEY, next);
    } catch {
      // Remembered for this visit only.
    }
  };

  return (
    <Page>
      <PageHeader
        title="My week"
        description={week ? `${formatShort(week.start)} to ${formatShort(week.end)}` : undefined}
        icon={<CalendarRange />}
        actions={
          <Tabs value={which} onValueChange={(v) => setWhich(v as Which)}>
            <TabsList>
              <TabsTrigger value="this">This week</TabsTrigger>
              <TabsTrigger value="next">Next week</TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />
      <PageBody className="space-y-5">
        {isLoading || !week ? (
          <PageLoading />
        ) : (
          <>
            <Summary week={week} which={which} capacity={capacity} sprint={sprint} />
            <div className="flex items-center gap-3">
              <h2 className="text-[13px] text-muted-foreground">{pluralize(week.tasks.length, "task")} for you</h2>
              <span className="flex-1" />
              <Tabs value={grouping} onValueChange={(v) => regroup(v as Grouping)}>
                <TabsList>
                  <TabsTrigger value="day">By day</TabsTrigger>
                  <TabsTrigger value="board">By board</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            {week.tasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title={which === "this" ? "A clear week" : "Next week is open"}
                description="Tasks assigned to you show here when they're due in the week or in a sprint running through it. Pick up something from a board, or ask your team what's next."
              />
            ) : (
              <div className="space-y-4">
                {groups.map((group) => (
                  <GroupBlock key={group.key} group={group} boards={boards} grouping={grouping} onOpen={(t) => navigate(`/boards/${t.boardId}?task=${t.id}`)} />
                ))}
              </div>
            )}
          </>
        )}
      </PageBody>
    </Page>
  );
}
