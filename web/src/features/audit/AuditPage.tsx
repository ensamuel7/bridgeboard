import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, formatAgo, parseTimestamp, toIsoDate } from "@/lib/dates";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { AuditEntry, AuditFilters, AuditOrder } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Combobox } from "@/components/ui/combobox";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/EmptyState";
import { Page, PageBody } from "@/components/Page";
import { PageHeader } from "@/components/PageHeader";
import { useCan } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { DataTable, type DataColumn, type Sort } from "@/components/DataTable";
import { Pagination } from "@/components/Pagination";
import { StatCard, StatRow } from "@/components/StatCard";
import { DateRange, rangeFor, type Preset, type Range } from "@/features/analytics/DateRange";
import { useBoards } from "@/features/boards/hooks";
import { useGoals } from "@/features/goals/hooks";
import { useSprints } from "@/features/sprints/hooks";
import { useMembers } from "@/features/teams/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { deadly, families, familyOf, isRemoval, verbs } from "@/features/audit/actions";

const ALL = "all";
const exact = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "medium" });

interface Known {
  boards: Set<number>;
  goals: Set<number>;
  sprints: Set<number>;
  removed: Set<string>;
}

function Subject({ entry, known, onOpenTask }: { entry: AuditEntry; known: Known; onOpenTask: (id: number) => void }) {
  const gone = isRemoval(entry.action) || known.removed.has(`${entry.subjectType}:${entry.subjectId}`);
  const name = <span className="font-medium">{entry.subjectName}</span>;

  if (gone) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="font-medium text-muted-foreground line-through decoration-muted-foreground/50">{entry.subjectName}</span>
        <Badge variant="muted">deleted</Badge>
      </span>
    );
  }

  const link = "font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-primary";

  if (entry.subjectType === "board" && known.boards.has(entry.subjectId)) return <Link to={`/boards/${entry.subjectId}`} className={link}>{entry.subjectName}</Link>;
  if (entry.subjectType === "goal" && known.goals.has(entry.subjectId)) return <Link to={`/goals/${entry.subjectId}`} className={link}>{entry.subjectName}</Link>;
  if (entry.subjectType === "sprint" && known.sprints.has(entry.subjectId)) return <Link to="/sprints" className={link}>{entry.subjectName}</Link>;
  if (entry.subjectType === "task") return <button onClick={() => onOpenTask(entry.subjectId)} className={link}>{entry.subjectName}</button>;

  return name;
}

function columns(known: Known, onOpenTask: (id: number) => void): DataColumn<AuditEntry>[] {
  return [
    {
      key: "when",
      header: "When",
      sortable: true,
      className: "w-[8.5rem] whitespace-nowrap text-muted-foreground",
      cell: (e) => (
        <Tooltip content={exact.format(parseTimestamp(e.createdAt))}>
          <span className="cursor-default tabular">{formatAgo(e.createdAt)}</span>
        </Tooltip>
      ),
    },
    {
      key: "who",
      header: "Who",
      className: "w-[11rem]",
      cell: (e) => (
        <span className="inline-flex min-w-0 items-center gap-2">
          <Avatar name={e.user.name} color={e.user.avatarColor} size="xs" />
          <span className="truncate">{e.user.name}</span>
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      className: "w-[15rem]",
      cell: (e) => {
        const family = familyOf(e.action);
        const Icon = family.icon;
        return (
          <span className="inline-flex items-center gap-2.5">
            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", family.tone)}>
              <Icon className="size-3.5" />
            </span>
            <span className="font-medium">{verbs[e.action]?.label ?? e.action}</span>
          </span>
        );
      },
    },
    {
      key: "subject",
      header: "Subject",
      cell: (e) => <Subject entry={e} known={known} onOpenTask={onOpenTask} />,
    },
    {
      key: "details",
      header: "Details",
      className: "text-muted-foreground",
      hideOnMobile: true,
      cell: (e) => e.details || <span className="text-muted-foreground/50">–</span>,
    },
  ];
}

function Summary({ team, filters, entries, total, partial }: { team: number; filters: AuditFilters; entries: AuditEntry[]; total: number; partial: boolean }) {
  const roleChanges = useQuery({
    queryKey: keys.audit(team, { ...filters, action: "member.role_changed", summary: true }),
    queryFn: () => api.teams.audit(team, 1, { ...filters, action: "member.role_changed" }),
    enabled: team > 0,
  });
  const counts = new Map<string, { name: string; n: number }>();

  for (const e of entries) counts.set(String(e.user.id), { name: e.user.name, n: (counts.get(String(e.user.id))?.n ?? 0) + 1 });

  const top = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  const scope = partial ? "on this page" : undefined;

  return (
    <StatRow>
      <StatCard label="Entries" value={total} hint="in this range" />
      <StatCard label="Deletions" value={deadly(entries).length} hint={scope ?? "deleted, removed or archived"} tone={deadly(entries).length ? "warn" : "default"} tooltip="Deleted boards, tasks, goals and more, removed members and archived boards" />
      <StatCard label="Role changes" value={roleChanges.data?.total ?? "–"} hint="members given another role" />
      <StatCard label="Most active" value={top?.name ?? "–"} hint={top ? `${pluralize(top.n, "change")}${scope ? `, ${scope}` : ""}` : undefined} />
    </StatRow>
  );
}

export function AuditPage() {
  const can = useCan();
  const team = useTeamId();
  const navigate = useNavigate();
  const [action, setAction] = useState(ALL);
  const [user, setUser] = useState(ALL);
  const [preset, setPreset] = useState<Preset>("30d");
  const [custom, setCustom] = useState<Range>({ from: toIsoDate(addDays(new Date(), -29)), to: toIsoDate(new Date()) });
  const range = useMemo(() => rangeFor(preset, custom), [preset, custom]);
  const filters: AuditFilters = useMemo(() => ({ action: action === ALL ? undefined : action, user: user === ALL ? undefined : Number(user), from: range.from, to: range.to }), [action, user, range]);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<Sort>({ key: "when", direction: "desc" });
  const order: AuditOrder = sort.direction === "asc" ? "oldest" : "newest";
  const audit = useQuery({ queryKey: [...keys.audit(team, filters, order), page], queryFn: () => api.teams.audit(team, page, filters, order), enabled: team > 0, placeholderData: keepPreviousData });
  const { data: members = [] } = useMembers(team);
  const { data: boards = [] } = useBoards(team);
  const { data: goals = [] } = useGoals(team);
  const { data: sprints = [] } = useSprints(team);
  const entries = useMemo(() => audit.data?.data ?? [], [audit.data]);
  const total = audit.data?.total ?? 0;
  const lastPage = audit.data?.lastPage ?? 1;

  const known: Known = useMemo(
    () => ({
      boards: new Set(boards.map((b) => b.id)),
      goals: new Set(goals.map((g) => g.id)),
      sprints: new Set(sprints.map((s) => s.id)),
      removed: new Set(entries.filter((e) => isRemoval(e.action)).map((e) => `${e.subjectType}:${e.subjectId}`)),
    }),
    [boards, goals, sprints, entries],
  );

  const firstPage =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  // A task's board is not in the log, so it is looked up first; a task that has gone since says so.
  const openTask = (id: number) =>
    api.tasks
      .get(id)
      .then((task) => navigate(`/boards/${task.boardId}?task=${task.id}`))
      .catch(toastError);

  if (team > 0 && !can("audit.view")) return <Navigate to="/week" replace />;

  const actionOptions = [
    { value: ALL, label: "Every action" },
    ...Object.entries(verbs).map(([key, v]) => {
      const family = familyOf(key);
      const Icon = family.icon;
      return { value: key, label: v.label, hint: family.label, keywords: families[family.key]?.label, icon: <Icon className="size-3.5 shrink-0 text-muted-foreground" /> };
    }),
  ];

  return (
    <Page>
      <PageHeader title="Audit log" description="Who changed what in the team" icon={<ScrollText />} crumbs={[{ label: "Team", to: "/team" }]} />
      <PageBody className="space-y-5">
        {audit.isLoading || team === 0 ? (
          <PageLoading />
        ) : (
          <>
            <Summary team={team} filters={filters} entries={entries} total={total} partial={lastPage > 1} />
            <div className="flex flex-wrap items-center gap-2">
              <Combobox aria-label="Action" className="w-full sm:w-60" value={action} onChange={firstPage(setAction)} searchPlaceholder="Find an action" options={actionOptions} />
              <Combobox
                aria-label="Person"
                className="w-full sm:w-52"
                value={user}
                onChange={firstPage(setUser)}
                searchPlaceholder="Find a person"
                options={[{ value: ALL, label: "Anyone" }, ...members.map((m) => ({ value: String(m.userId), label: m.name, keywords: m.email, icon: <Avatar name={m.name} color={m.avatarColor} size="xs" /> }))]}
              />
              <span className="flex-1" />
              <DateRange preset={preset} custom={custom} onPreset={firstPage(setPreset)} onCustom={firstPage(setCustom)} />
            </div>
            <DataTable
              caption="Audit log"
              mobileLead="action"
              rows={entries}
              rowKey={(e) => e.id}
              columns={columns(known, openTask)}
              sort={sort}
              onSort={firstPage(setSort)}
              busy={audit.isFetching}
              empty={
                <EmptyState
                  icon={ScrollText}
                  title="Nothing recorded"
                  description={action !== ALL || user !== ALL ? "No changes match these filters in this range. Try a wider range or clear a filter." : "Changes to members, roles, boards, sprints, goals and more appear here as people make them."}
                />
              }
            />
            {total > 0 ? <Pagination page={page} lastPage={lastPage} total={total} perPage={audit.data?.perPage ?? 30} noun={["entry", "entries"]} onPage={setPage} /> : null}
          </>
        )}
      </PageBody>
    </Page>
  );
}
