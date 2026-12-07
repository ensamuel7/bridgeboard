import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArchiveRestore, Goal as GoalIcon, KanbanSquare, LayoutGrid, List, Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { formatAgo, mondayOf, toIsoDate } from "@/lib/dates";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Board, BoardStatus, Goal } from "@/lib/types";
import { cn, pluralize, stagger } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { EmptyState } from "@/components/EmptyState";
import { FormSheet } from "@/components/FormSheet";
import { Page, PageBody } from "@/components/Page";
import { PageHeader } from "@/components/PageHeader";
import { PermissionGate, useCan } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { StatCard, StatRow } from "@/components/StatCard";
import { clickable, OpenHint } from "@/components/OpenHint";
import { useAnalytics } from "@/features/analytics/hooks";
import { useGoals } from "@/features/goals/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useBoards, useCreateBoard } from "@/features/boards/hooks";
import { BoardForm } from "@/features/boards/BoardForm";
import { BoardStatusBadge, boardStatuses } from "@/features/boards/BoardStatus";

type View = "grid" | "list";
type Sort = "name" | "recent" | "open";
type StatusFilter = "all" | BoardStatus | "archived";

const VIEW_KEY = "bridgeboard.boards.view";

function savedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function CreateBoardDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const create = useCreateBoard(useTeamId());
  const navigate = useNavigate();

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="New board" description="It starts with To do, In progress, Review and Done. Change them whenever you like.">
      <BoardForm
        submitLabel="Create board"
        pending={create.isPending}
        error={create.error}
        onSubmit={(input) => create.mutate(input, { onSuccess: (board) => { onOpenChange(false); navigate(`/boards/${board.id}`); } })}
      />
    </FormSheet>
  );
}

function BoardStats({ team, boards }: { team: number; boards: Board[] }) {
  const week = useMemo(() => ({ from: toIsoDate(mondayOf(new Date())), to: toIsoDate(new Date()) }), []);
  const { data } = useAnalytics(team, week);
  const open = boards.reduce((n, b) => n + b.openTasks, 0);
  const points = boards.reduce((n, b) => n + b.openPoints, 0);

  return (
    <StatRow>
      <StatCard label="Boards" value={boards.length} hint={`${boards.filter((b) => b.status === "active").length} active`} tooltip="Boards in this team, archived ones aside" />
      <StatCard label="Open tasks" value={open} hint={pluralize(points, "point")} tooltip="Tasks not yet in a done column, across every board" />
      <StatCard
        label="Done this week"
        value={data?.totals.doneTasks ?? "–"}
        hint={data ? pluralize(data.totals.donePoints, "point") : undefined}
        tooltip="Tasks completed since Monday"
      />
      <StatCard label="Overdue" value={data?.totals.overdue ?? "–"} tone={data && data.totals.overdue > 0 ? "bad" : "default"} tooltip="Open tasks past their due date" />
    </StatRow>
  );
}

function progressOf(board: Board) {
  const total = board.openTasks + board.doneTasks;
  return total ? (board.doneTasks / total) * 100 : 0;
}

function Progress({ board }: { board: Board }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${progressOf(board)}%`, backgroundColor: board.color }} />
    </div>
  );
}

function GoalChips({ board, goals }: { board: Board; goals: Goal[] }) {
  const linked = goals.filter((g) => board.goalIds.includes(g.id));

  if (linked.length === 0) return null;

  return (
    <div className="flex min-w-0 flex-wrap gap-1">
      {linked.slice(0, 2).map((g) => (
        <span key={g.id} className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
          <GoalIcon className="size-3 shrink-0" style={{ color: g.color }} />
          <span className="truncate">{g.title}</span>
        </span>
      ))}
      {linked.length > 2 ? <span className="text-[11px] text-muted-foreground">+{linked.length - 2}</span> : null}
    </div>
  );
}

function RestoreButton({ board }: { board: Board }) {
  const queries = useQueryClient();
  const restore = useMutation({
    mutationFn: () => api.boards.restore(board.id),
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.boards(board.teamId) });
      toast.success(`Restored ${board.name}`);
    },
    onError: toastError,
  });

  return (
    <Button size="sm" variant="outline" disabled={restore.isPending} onClick={(e) => { e.preventDefault(); restore.mutate(); }}>
      <ArchiveRestore /> Restore
    </Button>
  );
}

function BoardCard({ board, goals, archived, index }: { board: Board; goals: Goal[]; archived: boolean; index: number }) {
  const can = useCan();
  const body = (
    <>
      <div className="flex items-start gap-2.5">
        <span className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: board.color }} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{board.name}</h2>
          <p className="text-[12px] tabular text-muted-foreground">{board.key}</p>
        </div>
        {archived ? <span className="text-[11px] text-muted-foreground">Archived</span> : <BoardStatusBadge status={board.status} />}
        {!archived ? <OpenHint label="Open board" className="-mt-1 -mr-1.5" /> : null}
      </div>
      <p className="line-clamp-2 min-h-[2.5rem] text-[13px] text-muted-foreground">{board.description || "No description yet."}</p>
      <div className="space-y-1.5">
        <Progress board={board} />
        <p className="flex justify-between text-[12px] tabular text-muted-foreground">
          <span>
            {board.openTasks} open, {board.doneTasks} done
          </span>
          <span>{pluralize(board.openPoints, "pt")} open</span>
        </p>
      </div>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <GoalChips board={board} goals={goals} />
        {archived && can("boards.manage") ? <RestoreButton board={board} /> : null}
      </div>
    </>
  );

  const className = cn(
    "flex animate-enter flex-col gap-3 rounded-xl border bg-card p-4",
    !archived && cn(clickable, "hover:-translate-y-px hover:border-input hover:shadow-[0_4px_14px_-4px_rgba(19,26,58,0.14)]"),
  );

  return archived ? (
    <div style={stagger(index)} className={className}>{body}</div>
  ) : (
    <Link to={`/boards/${board.id}`} style={stagger(index)} className={className}>
      {body}
    </Link>
  );
}

function BoardRow({ board, goals, archived }: { board: Board; goals: Goal[]; archived: boolean }) {
  const can = useCan();
  const cells = (
    <>
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: board.color }} />
        <span className="truncate font-medium">{board.name}</span>
        <span className="shrink-0 text-[12px] tabular text-muted-foreground">{board.key}</span>
      </span>
      <span className="hidden md:block">{archived ? <span className="text-[12px] text-muted-foreground">Archived</span> : <BoardStatusBadge status={board.status} />}</span>
      <span className="hidden lg:block">
        <Progress board={board} />
      </span>
      <span className="text-right text-[12.5px] tabular text-muted-foreground">
        {board.openTasks} open, {board.doneTasks} done
      </span>
      <span className="hidden text-right text-[12.5px] tabular text-muted-foreground sm:block">{board.openPoints} pts</span>
      <span className="hidden min-w-0 xl:block">
        <GoalChips board={board} goals={goals} />
      </span>
      <span className="flex items-center justify-end gap-2">
        {archived && can("boards.manage") ? <RestoreButton board={board} /> : <span className="text-[12px] text-muted-foreground">{formatAgo(board.createdAt)}</span>}
        {!archived ? <OpenHint label="Open board" /> : null}
      </span>
    </>
  );
  const grid =
    "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 px-4 py-2.5 text-[13px] sm:grid-cols-[minmax(0,1fr)_auto_4rem_auto] md:grid-cols-[minmax(0,1fr)_6.5rem_auto_4rem_8.5rem] lg:grid-cols-[minmax(0,1fr)_6.5rem_8rem_8.5rem_4rem_8.5rem] xl:grid-cols-[minmax(0,1fr)_6.5rem_8rem_8.5rem_4rem_12rem_8.5rem]";

  return archived ? (
    <li className={grid}>{cells}</li>
  ) : (
    <li>
      <Link to={`/boards/${board.id}`} className={cn(grid, clickable, "hover:bg-muted/60 focus-visible:ring-inset focus-visible:ring-offset-0")}>
        {cells}
      </Link>
    </li>
  );
}

function sortBoards(boards: Board[], sort: Sort) {
  const sorted = [...boards];

  if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "recent") sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (sort === "open") sorted.sort((a, b) => b.openTasks - a.openTasks);

  return sorted;
}

function Toolbar({ search, setSearch, status, setStatus, sort, setSort, view, setView }: {
  search: string;
  setSearch: (v: string) => void;
  status: StatusFilter;
  setStatus: (v: StatusFilter) => void;
  sort: Sort;
  setSort: (v: Sort) => void;
  view: View;
  setView: (v: View) => void;
}) {
  const filters: { value: StatusFilter; label: string }[] = [{ value: "all", label: "All" }, ...boardStatuses.map((s) => ({ value: s.value, label: s.label })), { value: "archived", label: "Archived" }];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground pointer-coarse:top-3" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search boards" className="pl-8" aria-label="Search boards" />
      </div>
      <div className="flex h-8 items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 pointer-coarse:h-10">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatus(f.value)}
            className={cn("h-7 shrink-0 whitespace-nowrap rounded-[5px] px-2.5 text-xs transition-colors pointer-coarse:h-9", status === f.value ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            {f.label}
          </button>
        ))}
      </div>
      <span className="flex-1" />
      <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
        <SelectTrigger className="w-40" aria-label="Sort boards">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="name">Name, A to Z</SelectItem>
          <SelectItem value="recent">Newest first</SelectItem>
          <SelectItem value="open">Most open tasks</SelectItem>
        </SelectContent>
      </Select>
      <div className="flex rounded-md border bg-card p-0.5">
        <Tooltip content="Grid">
          <button onClick={() => setView("grid")} aria-label="Grid view" aria-pressed={view === "grid"} className={cn("flex size-7 items-center justify-center rounded pointer-coarse:size-9", view === "grid" ? "bg-muted text-foreground" : "text-muted-foreground")}>
            <LayoutGrid className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="List">
          <button onClick={() => setView("list")} aria-label="List view" aria-pressed={view === "list"} className={cn("flex size-7 items-center justify-center rounded pointer-coarse:size-9", view === "list" ? "bg-muted text-foreground" : "text-muted-foreground")}>
            <List className="size-4" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

export function BoardsPage() {
  const team = useTeamId();
  const { data: boards = [], isLoading } = useBoards(team);
  const [status, setStatus] = useState<StatusFilter>("all");
  const archived = useQuery({ queryKey: keys.archivedBoards(team), queryFn: () => api.boards.archived(team), enabled: team > 0 && status === "archived" });
  const { data: goals = [] } = useGoals(team);
  const [params, setParams] = useSearchParams();
  const [creatingState, setCreatingState] = useState(false);
  const creating = creatingState || params.get("new") === "1";
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [view, setViewState] = useState<View>(savedView);
  const showingArchived = status === "archived";
  const source = useMemo(() => (showingArchived ? (archived.data ?? []) : boards), [showingArchived, archived.data, boards]);

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = source.filter(
      (b) => (showingArchived || status === "all" || b.status === status) && (!needle || `${b.name} ${b.key} ${b.description}`.toLowerCase().includes(needle)),
    );
    return sortBoards(filtered, sort);
  }, [source, search, sort, status, showingArchived]);

  const setCreating = (next: boolean) => {
    setCreatingState(next);
    if (!next && params.has("new")) setParams({}, { replace: true });
  };

  const setView = (next: View) => {
    setViewState(next);

    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Remembered for this visit only.
    }
  };

  const newButton = (
    <PermissionGate permission="boards.create">
      <Button onClick={() => setCreating(true)}>
        <Plus /> New board
      </Button>
    </PermissionGate>
  );

  const loading = isLoading || team === 0 || (showingArchived && archived.isLoading);

  return (
    <Page>
      <PageHeader title="Boards" description="Every board in this team" icon={<KanbanSquare />} actions={newButton} />
      <PageBody className="space-y-5">
        <BoardStats team={team} boards={boards} />
        <Toolbar search={search} setSearch={setSearch} status={status} setStatus={setStatus} sort={sort} setSort={setSort} view={view} setView={setView} />
        {loading ? (
          <PageLoading />
        ) : shown.length === 0 ? (
          source.length === 0 && !showingArchived ? (
            <EmptyState icon={KanbanSquare} title="No boards yet" description="A board holds one stream of work: a product, a project or a team's support queue." action={newButton} />
          ) : (
            <EmptyState
              icon={showingArchived ? ArchiveRestore : Search}
              title={showingArchived ? "Nothing archived" : "No boards match"}
              description={showingArchived ? "Archived boards appear here, ready to restore." : "Try another search, or a different status."}
            />
          )
        ) : view === "grid" ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {shown.map((board, i) => (
              <BoardCard key={board.id} board={board} goals={goals} archived={showingArchived} index={i} />
            ))}
          </div>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {shown.map((board) => (
              <BoardRow key={board.id} board={board} goals={goals} archived={showingArchived} />
            ))}
          </ul>
        )}
        {shown.length > 0 ? <p className="text-xs text-muted-foreground">{pluralize(shown.length, "board")} shown</p> : null}
      </PageBody>
      <CreateBoardDialog open={creating} onOpenChange={setCreating} />
    </Page>
  );
}
