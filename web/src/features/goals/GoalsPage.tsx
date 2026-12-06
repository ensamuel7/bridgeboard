import { useState } from "react";
import { Link } from "react-router";
import { CalendarClock, Goal as GoalIcon, Plus } from "lucide-react";
import { formatShort, parseDate, toIsoDate } from "@/lib/dates";
import type { Goal, GoalStatus } from "@/lib/types";
import { ListToolbar } from "@/components/ListToolbar";
import { clickable, OpenHint } from "@/components/OpenHint";
import { statuses } from "@/features/goals/GoalBits";
import { cn, pluralize, stagger } from "@/lib/utils";
import { StatCard, StatRow } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useGoals } from "@/features/goals/hooks";
import { GoalForm } from "@/features/goals/GoalForm";
import { ProgressBar, StatusBadge } from "@/features/goals/GoalBits";

function untilTarget(goal: Goal): { text: string; late: boolean } {
  const diff = Math.round((parseDate(goal.targetOn ?? "").getTime() - parseDate(toIsoDate(new Date())).getTime()) / 86_400_000);

  if (goal.status === "done") return { text: "done", late: false };
  if (diff < 0) return { text: `${pluralize(-diff, "day")} overdue`, late: true };
  if (diff === 0) return { text: "due today", late: false };

  return { text: `${pluralize(diff, "day")} left`, late: false };
}

export function GoalsPage() {
  const team = useTeamId();
  const { data: goals = [], isLoading } = useGoals(team);
  const { data: boards = [] } = useBoards(team);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | GoalStatus>("all");
  const [sort, setSort] = useState<"target" | "progress" | "title">("target");
  const shown = goals
    .filter((g) => (filter === "all" || g.status === filter) && `${g.title} ${g.description}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (sort === "title" ? a.title.localeCompare(b.title) : sort === "progress" ? a.progress.percent - b.progress.percent : (a.targetOn ?? "9999").localeCompare(b.targetOn ?? "9999")));

  const newButton = (
    <PermissionGate permission="goals.manage">
      <Button onClick={() => setCreating(true)}><Plus /> New goal</Button>
    </PermissionGate>
  );

  return (
    <Page>
      <PageHeader title="Goals" description="Outcomes the team is working towards, measured by the tasks behind them" icon={<GoalIcon />} actions={newButton} />
      <PageBody>
        {isLoading || team === 0 ? (
          <PageLoading />
        ) : goals.length === 0 ? (
          <EmptyState icon={GoalIcon} title="No goals yet" description="Link boards and tasks to a goal and its progress fills in as work gets done." action={newButton} />
        ) : (
          <div className="space-y-5">
          <StatRow>
            <StatCard label="On track" value={goals.filter((g) => g.status === "on_track").length} tone="good" />
            <StatCard label="At risk" value={goals.filter((g) => g.status === "at_risk").length} tone={goals.some((g) => g.status === "at_risk") ? "warn" : "default"} />
            <StatCard label="Off track" value={goals.filter((g) => g.status === "off_track").length} tone={goals.some((g) => g.status === "off_track") ? "bad" : "default"} />
            <StatCard label="Done" value={goals.filter((g) => g.status === "done").length} />
          </StatRow>
          <ListToolbar
            search={search}
            onSearch={setSearch}
            placeholder="Search goals"
            filter={filter}
            onFilter={setFilter}
            filters={[{ value: "all", label: "All", count: goals.length }, ...statuses.map((st) => ({ value: st.value, label: st.label, count: goals.filter((g) => g.status === st.value).length }))]}
            sort={sort}
            onSort={setSort}
            sorts={[
              { value: "target", label: "Target date" },
              { value: "progress", label: "Least complete first" },
              { value: "title", label: "Title" },
            ]}
          />
          {shown.length === 0 ? <EmptyState icon={GoalIcon} title="No goals match" description="Try another search or status." /> : null}
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {shown.map((goal, i) => (
              <Link key={goal.id} to={`/goals/${goal.id}`} style={stagger(i)} className={cn("flex animate-enter flex-col gap-3 rounded-xl border bg-card p-4 hover:-translate-y-px hover:border-input hover:shadow-[0_4px_14px_-4px_rgba(19,26,58,0.14)]", clickable)}>
                <div className="flex items-start gap-2">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: goal.color }} />
                  <h2 className="line-clamp-2 flex-1 font-semibold leading-snug">{goal.title}</h2>
                  <StatusBadge status={goal.status} />
                  <OpenHint label="Open goal" className="-mt-1 -mr-1.5" />
                </div>
                <p className="line-clamp-2 min-h-[2.5rem] text-[13px] text-muted-foreground">{goal.description || "No description."}</p>
                <ProgressBar progress={goal.progress} color={goal.color} />
                <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {goal.targetOn ? (
                    <span className={cn("inline-flex items-center gap-1", untilTarget(goal).late && "text-rose")}>
                      <CalendarClock className="size-3" /> {formatShort(goal.targetOn)}, {untilTarget(goal).text}
                    </span>
                  ) : (
                    <span>No target date</span>
                  )}
                  <span>{pluralize(goal.boardIds.length, "board")}</span>
                </p>
              </Link>
            ))}
          </div>
          </div>
        )}
      </PageBody>
      <FormSheet open={creating} onOpenChange={setCreating} title="New goal" description="An outcome, with the boards whose work counts towards it">
        <GoalForm team={team} boards={boards} onDone={() => setCreating(false)} />
      </FormSheet>
    </Page>
  );
}
