import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { CalendarRange, CheckCircle2, Timer } from "lucide-react";
import { api } from "@/lib/api";
import { formatLong, formatShort } from "@/lib/dates";
import { keys } from "@/lib/keys";
import type { Board, Task } from "@/lib/types";
import { pluralize, stagger } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PageLoading } from "@/components/Spinner";
import { TaskCard } from "@/features/tasks/TaskCard";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { activeSprint, useSprints } from "@/features/sprints/hooks";
import { SprintProgress } from "@/features/sprints/SprintBits";

type Which = "this" | "next";

function PointsMeter({ planned, done, capacity }: { planned: number; done: number; capacity: number }) {
  const scale = Math.max(planned, capacity, 1);
  const over = capacity > 0 && planned > capacity;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-baseline gap-6">
        <div>
          <p className="text-2xl font-semibold tabular">{done}<span className="text-base text-muted-foreground">/{planned}</span></p>
          <p className="text-xs text-muted-foreground">points done of planned</p>
        </div>
        {capacity > 0 ? (
          <div>
            <p className={over ? "text-2xl font-semibold tabular text-rose" : "text-2xl font-semibold tabular"}>{capacity}</p>
            <p className="text-xs text-muted-foreground">{over ? `capacity, ${planned - capacity} over` : "capacity"}</p>
          </div>
        ) : null}
      </div>
      <div className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary/25" style={{ width: `${(planned / scale) * 100}%` }} />
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${(done / scale) * 100}%` }} />
        {capacity > 0 ? <div className="absolute inset-y-0 w-0.5 bg-saffron" style={{ left: `${(capacity / scale) * 100}%` }} title="Capacity" /> : null}
      </div>
    </div>
  );
}

function groupByBoard(tasks: Task[], boards: Board[]) {
  const groups = new Map<number, Task[]>();

  for (const task of tasks) groups.set(task.boardId, [...(groups.get(task.boardId) ?? []), task]);

  return [...groups.entries()].map(([boardId, list]) => ({ board: boards.find((b) => b.id === boardId), tasks: list }));
}

export function WeekPage() {
  const [which, setWhich] = useState<Which>("this");
  const { data: week, isLoading } = useQuery({ queryKey: keys.week(which), queryFn: () => api.me.week(which) });
  const team = useTeamId();
  const { data: boards = [] } = useBoards(team);
  const { data: sprints = [] } = useSprints(team);
  const sprint = activeSprint(sprints);
  const navigate = useNavigate();
  const tasks = week?.tasks ?? [];
  const groups = groupByBoard(tasks, boards);
  const capacity = Math.max(0, ...groups.map((g) => g.board?.weeklyCapacity ?? 0));

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader
        title="My week"
        description={week ? `${formatLong(week.start)} to ${formatShort(week.end)}` : "What you've planned and what's due"}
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
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl space-y-5 p-6">
          {isLoading || !week ? (
            <PageLoading />
          ) : (
            <>
              {sprint ? (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border bg-card px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[13px] font-semibold">
                      <Timer className="size-3.5 text-primary" /> {sprint.name}
                      <span className="font-normal text-muted-foreground">ends {formatShort(sprint.endsOn)}</span>
                    </p>
                    {sprint.goal ? <p className="truncate text-[12.5px] text-muted-foreground">{sprint.goal}</p> : null}
                  </div>
                  <div className="w-full sm:w-64">
                    <SprintProgress sprint={sprint} />
                  </div>
                </div>
              ) : null}
              <PointsMeter planned={week.points.planned} done={week.points.done} capacity={capacity} />
              {tasks.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title={which === "this" ? "Nothing planned this week" : "Next week is open"}
                  description="Tasks assigned to you show here when they're due this week or in a sprint running through it."
                />
              ) : (
                groups.map(({ board, tasks: list }) => (
                  <section key={board?.id ?? list[0].boardId} className="space-y-2">
                    <h2 className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: board?.color ?? "#64748b" }} />
                      {board?.name ?? "Board"}
                      <span className="font-normal text-muted-foreground">{pluralize(list.length, "task")}</span>
                    </h2>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {list.map((task, i) => (
                        <TaskCard key={task.id} task={task} done={!!task.completedAt} style={stagger(i)} className="animate-enter cursor-pointer" onClick={() => navigate(`/boards/${task.boardId}?task=${task.id}`)} />
                      ))}
                    </div>
                  </section>
                ))
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
