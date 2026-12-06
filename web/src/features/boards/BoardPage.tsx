import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { PageHeader } from "@/components/PageHeader";
import { Page } from "@/components/Page";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { QueryFailed } from "@/components/QueryFailed";
import { cn } from "@/lib/utils";
import { useMembers, useTags } from "@/features/teams/hooks";
import { useSprints } from "@/features/sprints/hooks";
import { StatCard, StatRow } from "@/components/StatCard";
import { mondayOf, toIsoDate } from "@/lib/dates";
import type { Board } from "@/lib/types";
import { TaskSheet } from "@/features/tasks/TaskSheet";
import { useBoard } from "@/features/boards/hooks";
import { useBoardLive } from "@/features/boards/useBoardLive";
import { applyFilters, FiltersBar, noFilters } from "@/features/boards/Filters";
import { Kanban } from "@/features/boards/Kanban";
import { BoardSettingsDialog } from "@/features/boards/BoardSettingsDialog";

// Live updates are a nicety, so their state is a quiet dot; a real problem saving work shows in the sidebar instead.
function LiveDot({ joined }: { joined: boolean }) {
  return (
    <Tooltip content={joined ? "Live: your team's changes appear as they happen" : "Live updates are reconnecting. Your changes still save."}>
      <span className="relative inline-flex size-2 shrink-0 translate-y-[-1px]" aria-label={joined ? "Live updates on" : "Live updates reconnecting"}>
        {joined ? <span className="absolute inset-0 animate-ping rounded-full bg-fern/50 [animation-duration:2.5s]" /> : null}
        <span className={cn("relative size-2 rounded-full", joined ? "bg-fern" : "bg-muted-foreground/40")} />
      </span>
    </Tooltip>
  );
}

function BoardStats({ board }: { board: Board }) {
  const columns = board.columns ?? [];
  const open = columns.filter((c) => !c.isDone);
  const review = open.filter((c) => c.requiresConfirmation);
  const doneIds = new Set(columns.filter((c) => c.isDone).map((c) => c.id));
  const monday = toIsoDate(mondayOf(new Date()));
  const doneThisWeek = (board.tasks ?? []).filter((t) => doneIds.has(t.columnId) && t.completedAt && t.completedAt.slice(0, 10) >= monday).length;
  const sum = (list: typeof columns, key: "taskCount" | "totalPoints") => list.reduce((n, c) => n + c[key], 0);

  return (
    <StatRow className="hidden shrink-0 px-6 pt-4 md:grid lg:grid-cols-4">
      <StatCard compact label="Open" value={sum(open, "taskCount")} tooltip="Tasks in columns that aren't done" />
      <StatCard compact label="In review" value={sum(review, "taskCount")} tooltip="Tasks in columns whose moves are reviewed" />
      <StatCard compact label="Done this week" value={doneThisWeek} tone={doneThisWeek > 0 ? "good" : "default"} tooltip="Loaded tasks completed since Monday" />
      <StatCard compact label="Open points" value={sum(open, "totalPoints")} tooltip="Estimated points still to do on this board" />
    </StatRow>
  );
}

export function BoardPage() {
  const boardId = Number(useParams().boardId);
  const [params, setParams] = useSearchParams();
  const { data: board, isLoading, error, refetch } = useBoard(boardId);
  const { data: members = [] } = useMembers(board?.teamId ?? 0);
  const { data: tags = [] } = useTags(board?.teamId ?? 0);
  const { data: sprints = [] } = useSprints(board?.teamId ?? 0);
  const [filters, setFilters] = useState(noFilters);
  const [settings, setSettings] = useState(false);
  const joined = useBoardLive(boardId);
  const tasks = useMemo(() => applyFilters(board?.tasks ?? [], filters), [board?.tasks, filters]);
  const openTask = Number(params.get("task")) || null;

  const setOpenTask = (id: number | null) => {
    const next = new URLSearchParams(params);

    if (id) next.set("task", String(id));
    else next.delete("task");
    setParams(next, { replace: !id });
  };

  const openKey = openTask ? board?.tasks?.find((t) => t.id === openTask)?.key : undefined;

  if (error && !board) return <QueryFailed error={error} what="board" back={{ to: "/boards", label: "All boards" }} onRetry={() => void refetch()} />;
  if (isLoading || !board) return <PageLoading />;

  return (
    <Page>
      <PageHeader
        crumbs={openKey ? [{ label: "Boards", to: "/boards" }, { label: board.name, to: `/boards/${board.id}` }] : [{ label: "Boards", to: "/boards" }]}
        title={
          openKey ?? (
            <span className="flex items-center gap-2.5">
              <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: board.color }} />
              <span className="truncate">{board.name}</span>
              <LiveDot joined={joined} />
            </span>
          )
        }
        description={board.description}
        actions={
          <PermissionGate permission="boards.manage">
            <Button variant="ghost" size="sm" onClick={() => setSettings(true)}>
              <Settings2 /> Settings
            </Button>
          </PermissionGate>
        }
        toolbar={<FiltersBar value={filters} onChange={setFilters} members={members} tags={tags} sprints={sprints} />}
      />
      <BoardStats board={board} />
      <div className="flex-1 overflow-hidden">
        <Kanban board={board} tasks={tasks} filtered={JSON.stringify(filters) !== JSON.stringify(noFilters)} onOpen={setOpenTask} />
      </div>
      <TaskSheet taskId={openTask} board={board} onClose={() => setOpenTask(null)} />
      <BoardSettingsDialog board={board} open={settings} onOpenChange={setSettings} />
    </Page>
  );
}
