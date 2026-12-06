import { useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { PageHeader } from "@/components/PageHeader";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { cn } from "@/lib/utils";
import { useMembers, useTags } from "@/features/teams/hooks";
import { useSprints } from "@/features/sprints/hooks";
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

export function BoardPage() {
  const boardId = Number(useParams().boardId);
  const [params, setParams] = useSearchParams();
  const { data: board, isLoading } = useBoard(boardId);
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

  if (isLoading || !board) return <PageLoading />;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader
        title={
          <span className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: board.color }} />
            {board.name}
            <LiveDot joined={joined} />
          </span>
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
      <div className="flex-1 overflow-hidden">
        <Kanban board={board} tasks={tasks} onOpen={setOpenTask} />
      </div>
      <TaskSheet taskId={openTask} board={board} onClose={() => setOpenTask(null)} />
      <BoardSettingsDialog board={board} open={settings} onOpenChange={setSettings} />
    </div>
  );
}
