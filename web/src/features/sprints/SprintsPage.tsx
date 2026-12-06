import { useState } from "react";
import { CheckCircle2, MoreHorizontal, Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { formatShort } from "@/lib/dates";
import type { Sprint } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { PermissionGate, useCan } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { useDeleteSprint, useSprints } from "@/features/sprints/hooks";
import { SprintProgress, SprintStatusBadge } from "@/features/sprints/SprintBits";
import { SprintSheet } from "@/features/sprints/SprintSheet";
import { CompleteSprintSheet } from "@/features/sprints/CompleteSprintSheet";

function SprintRow({ team, sprint, planned, onEdit }: { team: number; sprint: Sprint; planned: Sprint[]; onEdit: () => void }) {
  const can = useCan();
  const remove = useDeleteSprint(team, sprint);
  const [completing, setCompleting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <li className="animate-enter grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_14rem_auto] sm:items-center">
      <div className="min-w-0 space-y-1">
        <div className="flex items-center gap-2">
          <h2 className="truncate text-[14px] font-semibold">{sprint.name}</h2>
          <SprintStatusBadge status={sprint.status} />
        </div>
        <p className="text-[12.5px] text-muted-foreground">
          {formatShort(sprint.startsOn)} to {formatShort(sprint.endsOn)}
          {sprint.goal ? <span className="text-foreground/80">, {sprint.goal}</span> : null}
        </p>
      </div>
      <SprintProgress sprint={sprint} />
      <div className="flex items-center justify-end gap-1">
        {sprint.status === "active" && can("sprints.manage") ? (
          <Button size="sm" variant="outline" onClick={() => setCompleting(true)}>
            <CheckCircle2 /> Complete
          </Button>
        ) : null}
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
      <CompleteSprintSheet team={team} sprint={sprint} planned={planned} open={completing} onOpenChange={setCompleting} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${sprint.name}?`}
        description="Its tasks go back to the backlog."
        confirmLabel="Delete sprint"
        destructive
        onConfirm={() => remove.mutate(undefined)}
      />
    </li>
  );
}

export function SprintsPage() {
  const team = useTeamId();
  const { data: sprints = [], isLoading } = useSprints(team);
  const [editing, setEditing] = useState<Sprint | undefined>();
  const [open, setOpen] = useState(false);
  const current = sprints.filter((s) => s.status !== "completed");
  const done = sprints.filter((s) => s.status === "completed").reverse();
  const planned = sprints.filter((s) => s.status === "planned");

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
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title="Sprints" description="Time-boxed plans across the team's boards" icon={<Timer />} actions={newButton} />
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {isLoading ? (
          <PageLoading />
        ) : sprints.length === 0 ? (
          <EmptyState icon={Timer} title="No sprints yet" description="Plan the next two weeks: create a sprint, then put tasks in it from each task's Sprint property." action={newButton} />
        ) : (
          <div className="mx-auto max-w-5xl space-y-8">
            {current.length > 0 ? (
              <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                {current.map((s) => (
                  <SprintRow key={s.id} team={team} sprint={s} planned={planned.filter((p) => p.id !== s.id)} onEdit={() => show(s)} />
                ))}
              </ul>
            ) : null}
            {done.length > 0 ? (
              <section className="space-y-2">
                <h2 className="px-1 text-[13px] text-muted-foreground">Completed</h2>
                <ul className="divide-y overflow-hidden rounded-xl border bg-card">
                  {done.map((s) => (
                    <SprintRow key={s.id} team={team} sprint={s} planned={[]} onEdit={() => show(s)} />
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </div>
      <SprintSheet team={team} sprint={editing} after={editing ? undefined : sprints[sprints.length - 1]} open={open} onOpenChange={setOpen} />
    </div>
  );
}
