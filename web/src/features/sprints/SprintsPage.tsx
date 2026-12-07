import { useState } from "react";
import { CheckCircle2, MoreHorizontal, Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { formatShort, parseDate, toIsoDate } from "@/lib/dates";
import type { Sprint, SprintStatus } from "@/lib/types";
import { ListToolbar } from "@/components/ListToolbar";
import { clickable, OpenHint } from "@/components/OpenHint";
import { cn, pluralize } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { PermissionGate, useCan } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useDeleteSprint, useSprints } from "@/features/sprints/hooks";
import { SprintStatusBadge } from "@/features/sprints/SprintBits";
import { ProgressRing, StatCard, StatRow } from "@/components/StatCard";
import { useAnalytics } from "@/features/analytics/hooks";
import { SprintSheet } from "@/features/sprints/SprintSheet";
import { CompleteSprintSheet } from "@/features/sprints/CompleteSprintSheet";

// One template for every row so the columns line up down the list; below lg the cells stack into named areas.
const ROW =
  "[grid-template-areas:'name_name''bar_percent''numbers_actions'] grid-cols-[minmax(0,1fr)_auto] lg:[grid-template-areas:none] lg:grid-cols-[minmax(0,1fr)_12rem_10.5rem_3rem_10.5rem]";

function SprintRow({ team, sprint, planned, onEdit }: { team: number; sprint: Sprint; planned: Sprint[]; onEdit: () => void }) {
  const can = useCan();
  const remove = useDeleteSprint(team, sprint);
  const [completing, setCompleting] = useState(false);
  const [completions, setCompletions] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const { totalTasks, doneTasks, totalPoints, donePoints } = sprint.progress;
  const percent = totalPoints > 0 ? (donePoints / totalPoints) * 100 : totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;
  const opens = can("sprints.manage") && sprint.status !== "completed";

  const startCompleting = () => {
    setCompletions((n) => n + 1);
    setCompleting(true);
  };

  return (
    <>
      <li
        onClick={opens ? onEdit : undefined}
        className={cn("animate-enter grid items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5", ROW, opens && "group cursor-pointer transition-colors hover:bg-muted/50")}
      >
        <div className="min-w-0 [grid-area:name] lg:[grid-area:auto]">
          <div className="flex items-center gap-2">
            {opens ? (
              <button onClick={onEdit} className={cn("truncate rounded text-left text-[14px] font-semibold", clickable, "focus-visible:ring-offset-0")}>
                {sprint.name}
              </button>
            ) : (
              <h2 className="truncate text-[14px] font-semibold">{sprint.name}</h2>
            )}
            <SprintStatusBadge status={sprint.status} />
          </div>
          <p className="truncate text-[12.5px] text-muted-foreground">
            {formatShort(sprint.startsOn)} to {formatShort(sprint.endsOn)}
            <span className="text-muted-foreground/80">, {timing(sprint)}</span>
            {sprint.goal ? <span className="text-foreground/75">. {sprint.goal}</span> : null}
          </p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted [grid-area:bar] lg:[grid-area:auto]">
          <div className="h-full rounded-full bg-chart-1 transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-[12px] tabular text-muted-foreground [grid-area:numbers] lg:[grid-area:auto] lg:text-right">
          {doneTasks}/{totalTasks} tasks, {donePoints}/{totalPoints} pts
          <span className="block text-[11.5px] text-muted-foreground/80">{perWeek(sprint)} pts a week</span>
        </p>
        <p className="text-right text-[13px] font-semibold tabular [grid-area:percent] lg:[grid-area:auto]">{Math.round(percent)}%</p>
        <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-end gap-1 [grid-area:actions] lg:[grid-area:auto]">
          {sprint.status === "active" && can("sprints.manage") ? (
            <Button size="sm" variant="outline" onClick={startCompleting}>
              <CheckCircle2 /> Complete
            </Button>
          ) : null}
          {opens ? <OpenHint label="Open sprint" /> : null}
          {can("sprints.manage") && sprint.status !== "completed" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${sprint.name}`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onEdit}>
                  <Pencil /> Edit sprint
                </DropdownMenuItem>
                <DropdownMenuItem destructive onSelect={() => setDeleting(true)}>
                  <Trash2 /> Delete sprint
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </li>
      {/* Outside the clickable row: React events bubble through portals, so clicks in these would open the edit sheet. */}
      <CompleteSprintSheet key={completions} team={team} sprint={sprint} planned={planned} open={completing} onOpenChange={setCompleting} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${sprint.name}?`}
        description="Its tasks go back to the backlog."
        confirmLabel="Delete sprint"
        destructive
        onConfirm={() => remove.mutate(undefined)}
      />
    </>
  );
}

function timing(sprint: Sprint): string {
  if (sprint.status === "completed") return "completed";

  const today = parseDate(toIsoDate(new Date())).getTime();
  const start = parseDate(sprint.startsOn).getTime();

  if (sprint.status === "planned" && start > today) return `starts in ${pluralize(Math.round((start - today) / 86_400_000), "day")}`;

  return `${pluralize(daysLeft(sprint), "day")} left`;
}

function perWeek(sprint: Sprint): number {
  const start = parseDate(sprint.startsOn).getTime();
  const end = Math.min(parseDate(sprint.endsOn).getTime(), parseDate(toIsoDate(new Date())).getTime());
  const weeks = Math.max(1, (end - start) / (7 * 86_400_000));

  return Math.round(sprint.progress.donePoints / weeks);
}

function daysLeft(sprint: Sprint): number {
  const end = parseDate(sprint.endsOn).getTime();
  const today = parseDate(toIsoDate(new Date())).getTime();
  return Math.max(0, Math.round((end - today) / 86_400_000) + 1);
}

function SprintStats({ team, sprints }: { team: number; sprints: Sprint[] }) {
  const active = sprints.find((s) => s.status === "active");
  const { data: analytics } = useAnalytics(team);
  const recent = analytics?.velocity.slice(-4) ?? [];
  const velocity = recent.length ? Math.round(recent.reduce((sum, w) => sum + w.points, 0) / recent.length) : 0;
  const progress = active ? active.progress : null;

  return (
    <StatRow>
      <StatCard
        label={active ? `${active.name} progress` : "Active sprint"}
        value={progress ? `${progress.donePoints}/${progress.totalPoints}` : "None"}
        hint={progress ? `points, ${progress.doneTasks}/${progress.totalTasks} tasks done` : "Starts when a planned sprint's dates arrive"}
        visual={progress ? <ProgressRing value={progress.donePoints} total={progress.totalPoints} size={48} /> : undefined}
        tooltip="Points done against points planned in the active sprint"
      />
      <StatCard label="Days left" value={active ? daysLeft(active) : "–"} hint={active ? `ends ${formatShort(active.endsOn)}` : undefined} tooltip="Days until the active sprint ends, today included" />
      <StatCard
        label="Velocity"
        value={velocity}
        hint="points a week, last 4 weeks"
        trend={analytics?.velocity.map((w) => w.points)}
        tooltip="Average points completed per week over the last four weeks"
      />
      <StatCard label="Planned sprints" value={sprints.filter((s) => s.status === "planned").length} hint={`${sprints.filter((s) => s.status === "completed").length} completed`} />
    </StatRow>
  );
}

export function SprintsPage() {
  const team = useTeamId();
  const { data: sprints = [], isLoading } = useSprints(team);
  const [editing, setEditing] = useState<Sprint | undefined>();
  const [open, setOpen] = useState(false);
  const planned = sprints.filter((s) => s.status === "planned");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | SprintStatus>("all");
  const [sort, setSort] = useState<"timeline" | "name" | "progress">("timeline");
  const order: Record<SprintStatus, number> = { active: 0, planned: 1, completed: 2 };
  const shown = sprints
    .filter((s) => (filter === "all" || s.status === filter) && `${s.name} ${s.goal}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "progress"
          ? b.progress.donePoints / Math.max(b.progress.totalPoints, 1) - a.progress.donePoints / Math.max(a.progress.totalPoints, 1)
          : order[a.status] - order[b.status] || (a.status === "completed" ? b.startsOn.localeCompare(a.startsOn) : a.startsOn.localeCompare(b.startsOn)),
    );

  const show = (sprint?: Sprint) => {
    setEditing(sprint);
    setOpen(true);
  };

  const newButton = (
    <PermissionGate permission="sprints.manage">
      <Button onClick={() => show()}>
        <Plus /> New sprint
      </Button>
    </PermissionGate>
  );

  return (
    <Page>
      <PageHeader title="Sprints" description="Time-boxed plans across the team's boards" icon={<Timer />} actions={newButton} />
      <PageBody>
        {isLoading || team === 0 ? (
          <PageLoading />
        ) : sprints.length === 0 ? (
          <EmptyState icon={Timer} title="No sprints yet" description="Plan the next two weeks: create a sprint, then put tasks in it from each task's Sprint property." action={newButton} />
        ) : (
          <div className="space-y-6">
            <SprintStats team={team} sprints={sprints} />
            <ListToolbar
              search={search}
              onSearch={setSearch}
              placeholder="Search sprints"
              filter={filter}
              onFilter={setFilter}
              filters={[
                { value: "all", label: "All", count: sprints.length },
                { value: "active", label: "Active", count: sprints.filter((x) => x.status === "active").length },
                { value: "planned", label: "Planned", count: planned.length },
                { value: "completed", label: "Completed", count: sprints.filter((x) => x.status === "completed").length },
              ]}
              sort={sort}
              onSort={setSort}
              sorts={[
                { value: "timeline", label: "Active, then by date" },
                { value: "name", label: "Name" },
                { value: "progress", label: "Most complete" },
              ]}
            />
            {shown.length === 0 ? (
              <EmptyState icon={Timer} title="No sprints match" description="Try another search or status." />
            ) : (
              <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {shown.map((s) => (
                  <SprintRow key={s.id} team={team} sprint={s} planned={planned.filter((p) => p.id !== s.id)} onEdit={() => show(s)} />
                ))}
              </ul>
            )}
          </div>
        )}
      </PageBody>
      <SprintSheet team={team} sprint={editing} after={editing ? undefined : sprints[sprints.length - 1]} open={open} onOpenChange={setOpen} />
    </Page>
  );
}
