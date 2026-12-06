import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { BarChart3, Hourglass } from "lucide-react";
import { formatShort, toIsoDate, addDays } from "@/lib/dates";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { EmptyState } from "@/components/EmptyState";
import type { Duration, Priority, SlowTask } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { clickable, OpenHint } from "@/components/OpenHint";
import { Avatar } from "@/components/ui/avatar";
import { Tooltip } from "@/components/ui/tooltip";
import { BarList } from "@/components/charts/BarList";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { CappedList } from "@/components/CappedList";
import { Page, PageBody } from "@/components/Page";
import { PageHeader } from "@/components/PageHeader";
import { PriorityIcon } from "@/components/PriorityIcon";
import { PageLoading } from "@/components/Spinner";
import { StatCard, StatRow } from "@/components/StatCard";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useAnalytics } from "@/features/analytics/hooks";
import { DateRange, rangeFor, type Preset, type Range } from "@/features/analytics/DateRange";

const priorityOrder: Priority[] = ["urgent", "high", "medium", "low"];

const days = (n: number) => (n <= 0 ? "under a day" : n < 1.05 ? "1 day" : `${n.toFixed(1)} days`);

function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex h-full min-w-0 flex-col rounded-xl border bg-card">
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </header>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

function DurationRows({ rows }: { rows: Duration[] }) {
  const longest = Math.max(...rows.map((r) => r.longestDays), 1);

  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <Tooltip key={r.label} side="left" content={`${pluralize(r.tasks, "task")}, ${pluralize(r.points, "point")}; average ${days(r.averageDays)}, longest ${days(r.longestDays)}`}>
          <li className="space-y-1">
            <p className="flex items-baseline gap-2 text-[13px]">
              <span className="min-w-0 flex-1 truncate">{r.label}</span>
              <span className="shrink-0 tabular font-medium">{days(r.averageDays)}</span>
              <span className="w-24 shrink-0 text-right text-[12px] tabular text-muted-foreground">longest {r.longestDays <= 0 ? "<1d" : `${r.longestDays.toFixed(1)}d`}</span>
            </p>
            <div className="relative h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="absolute inset-y-0 left-0 rounded-full bg-chart-1/25" style={{ width: `${(r.longestDays / longest) * 100}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-chart-1" style={{ width: `${(r.averageDays / longest) * 100}%` }} />
            </div>
          </li>
        </Tooltip>
      ))}
    </ul>
  );
}

function SlowRows({ rows, onOpen }: { rows: SlowTask[]; onOpen: (t: SlowTask) => void }) {
  return (
    <ul className="-mx-2 divide-y">
      {rows.map((t, i) => (
        <li key={t.id}>
          <button onClick={() => onOpen(t)} className={cn("flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-[13px] hover:bg-muted/60", clickable, "focus-visible:ring-offset-0")}>
            <span className="w-5 shrink-0 text-right text-[12px] tabular text-muted-foreground">{i + 1}</span>
            <span className="w-16 shrink-0 text-[12px] tabular text-muted-foreground">{t.key}</span>
            <span className="min-w-0 flex-1 truncate">{t.title}</span>
            <span className="hidden max-w-32 shrink-0 truncate text-[12px] text-muted-foreground sm:block">{t.board}</span>
            <span className="w-20 shrink-0 text-right font-medium tabular">{days(t.days)}</span>
            <OpenHint label="Open task" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AnalyticsPage() {
  const team = useTeamId();
  const navigate = useNavigate();
  const [preset, setPreset] = useState<Preset>("8w");
  const [custom, setCustom] = useState<Range>({ from: toIsoDate(addDays(new Date(), -29)), to: toIsoDate(new Date()) });
  const range = useMemo(() => rangeFor(preset, custom), [preset, custom]);
  const { data, isLoading, isFetching, error } = useAnalytics(team, range);
  const { data: boards = [] } = useBoards(team);

  const openSlow = (t: SlowTask) => {
    const board = boards.find((b) => b.name === t.board);
    if (board) navigate(`/boards/${board.id}?task=${t.id}`);
  };

  return (
    <Page>
      <PageHeader
        title="Analytics"
        description={data ? `${formatShort(data.from)} to ${formatShort(data.to)}` : "How work flows through the team"}
        icon={<BarChart3 />}
        actions={<DateRange preset={preset} custom={custom} onPreset={setPreset} onCustom={setCustom} />}
      />
      <PageBody className={isFetching && data ? "space-y-5 opacity-70 transition-opacity" : "space-y-5 transition-opacity"}>
        {error && !data ? (
          <EmptyState
            icon={BarChart3}
            title="These numbers didn't load"
            description={error instanceof ApiError && error.status === 422 ? "Pick a range of two years or less." : errorMessage(error)}
          />
        ) : isLoading || !data ? (
          <PageLoading />
        ) : (
          <>
            <StatRow className="lg:grid-cols-3 xl:grid-cols-6">
              <StatCard label="Open now" value={data.totals.openTasks} hint={pluralize(data.totals.openPoints, "point")} tooltip="Tasks not in a done column, across every board" />
              <StatCard label="Done" value={data.totals.doneTasks} hint={pluralize(data.totals.donePoints, "point")} trend={data.velocity.map((w) => w.tasks)} tooltip="Tasks completed in the range" />
              <StatCard label="Created" value={data.totals.createdTasks} trend={data.intake.map((w) => w.tasks)} tooltip="Tasks created in the range" />
              <StatCard label="Net change" value={(data.totals.createdTasks - data.totals.doneTasks > 0 ? "+" : "") + (data.totals.createdTasks - data.totals.doneTasks)} hint="created minus done" tone={data.totals.createdTasks > data.totals.doneTasks ? "warn" : "good"} tooltip="Whether the backlog grew or shrank over the range" />
              <StatCard label="Overdue" value={data.totals.overdue} tone={data.totals.overdue > 0 ? "bad" : "good"} tooltip="Open tasks past their due date" />
              <StatCard label="Cycle time" value={data.totals.cycleDays > 0 ? days(data.totals.cycleDays) : "Under a day"} hint="created to done" tooltip="Average time from created to done for tasks finished in the range" />
            </StatRow>

            <Card title="Velocity and intake" description="Tasks finished and tasks created each week">
              <ColumnChart
                labels={data.velocity.map((w) => formatShort(w.week))}
                unit="tasks"
                series={[
                  { name: "Done", color: "var(--chart-1)", values: data.velocity.map((w) => w.tasks) },
                  { name: "Created", color: "var(--chart-2)", values: data.intake.map((w) => w.tasks) },
                ]}
              />
            </Card>

            <div className="grid items-stretch gap-5 lg:grid-cols-2">
              <Card title="Open work by priority">
                <BarList
                  empty="Nothing open."
                  items={[...data.byPriority]
                    .sort((a, b) => priorityOrder.indexOf(a.label as Priority) - priorityOrder.indexOf(b.label as Priority))
                    .map((b) => ({
                      key: b.label,
                      label: b.label[0].toUpperCase() + b.label.slice(1),
                      lead: <PriorityIcon priority={b.label as Priority} />,
                      value: b.tasks,
                      detail: `${pluralize(b.tasks, "task")}, ${pluralize(b.points, "point")}`,
                    }))}
                />
              </Card>
              <Card title="Workload" description="Open tasks each person owns">
                <CappedList
                  title="Workload"
                  items={data.workload}
                  empty="Nobody owns open work."
                  render={(rows) => (
                    <BarList
                      empty=""
                      items={rows.map((w) => ({
                        key: w.userId,
                        label: w.name,
                        lead: <Avatar name={w.name} color={w.avatarColor} size="xs" />,
                        value: w.openTasks,
                        detail: `${pluralize(w.openTasks, "task")}, ${pluralize(w.openPoints, "point")}`,
                      }))}
                    />
                  )}
                />
              </Card>
            </div>

            <div className="space-y-3">
              <h2 className="flex items-center gap-2 text-[14px] font-semibold">
                <Hourglass className="size-4 text-muted-foreground" /> Where time goes
              </h2>
              <div className="grid items-stretch gap-5 lg:grid-cols-3">
                <Card title="By board" description="Days from created to done, tasks finished in the range">
                  <CappedList title="Time by board" items={data.byBoard} empty="Nothing finished in this range." render={(rows) => <DurationRows rows={rows} />} />
                </Card>
                <Card title="By sprint" description="Days from created to done, per sprint">
                  <CappedList title="Time by sprint" items={data.bySprint} empty="No sprint work finished in this range." render={(rows) => <DurationRows rows={rows} />} />
                </Card>
                <Card title="Time in each column" description="How long tasks sit in a column, from their history">
                  <CappedList title="Time in each column" items={data.timeInColumn} empty="No moves in this range." render={(rows) => <DurationRows rows={rows} />} />
                </Card>
              </div>
              <Card title="Slowest tasks" description="Open longest, or took longest to finish. Click one to open it.">
                <CappedList title="Slowest tasks" limit={5} items={data.slowest} empty="Nothing to show for this range." render={(rows) => <SlowRows rows={rows} onOpen={openSlow} />} />
              </Card>
            </div>
          </>
        )}
      </PageBody>
    </Page>
  );
}
