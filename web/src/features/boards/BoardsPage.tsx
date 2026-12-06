import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { KanbanSquare, Plus } from "lucide-react";
import { formatAgo } from "@/lib/dates";
import { pluralize, stagger } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useBoards, useCreateBoard } from "@/features/boards/hooks";
import { BoardForm } from "@/features/boards/BoardForm";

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

export function BoardsPage() {
  const { data: boards = [], isLoading } = useBoards(useTeamId());
  const [creating, setCreating] = useState(false);

  const newButton = (
    <PermissionGate permission="boards.create">
      <Button onClick={() => setCreating(true)}>
        <Plus /> New board
      </Button>
    </PermissionGate>
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title="Boards" description="Every board in this team" icon={<KanbanSquare />} actions={newButton} />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {isLoading ? (
          <PageLoading />
        ) : boards.length === 0 ? (
          <EmptyState icon={KanbanSquare} title="No boards yet" description="A board holds one stream of work: a product, a project or a team's support queue." action={newButton} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {boards.map((board, i) => (
              <Link key={board.id} to={`/boards/${board.id}`} style={stagger(i)} className="group animate-enter rounded-xl border bg-card p-4 transition-[border-color,box-shadow] hover:border-input hover:shadow-[0_2px_8px_-2px_rgba(19,26,58,0.08)]">
                <div className="flex items-center gap-2.5">
                  <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: board.color }} />
                  <h2 className="truncate font-semibold">{board.name}</h2>
                  <span className="text-[12px] tabular text-muted-foreground">{board.key}</span>
                </div>
                <p className="mt-2 line-clamp-2 min-h-10 text-[13px] text-muted-foreground">{board.description || "No description yet."}</p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {pluralize(board.taskCount, "task")}, created {formatAgo(board.createdAt)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
      <CreateBoardDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
