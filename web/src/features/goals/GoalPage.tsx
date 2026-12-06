import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatLong } from "@/lib/dates";
import { keys } from "@/lib/keys";
import type { Board, Goal, Task } from "@/lib/types";
import { QueryFailed } from "@/components/QueryFailed";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Markdown } from "@/components/Markdown";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { PermissionGate } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { Section } from "@/components/Section";
import { TaskRow } from "@/features/tasks/TaskRow";
import { clickable, OpenHint } from "@/components/OpenHint";
import { cn } from "@/lib/utils";
import { useBoards } from "@/features/boards/hooks";
import { useDeleteGoal, useGoal } from "@/features/goals/hooks";
import { GoalForm } from "@/features/goals/GoalForm";
import { ProgressBar, StatusBadge } from "@/features/goals/GoalBits";

export function GoalPage() {
  const goalId = Number(useParams().goalId);
  const navigate = useNavigate();
  const { data: goal, isLoading, error, refetch } = useGoal(goalId);
  const { data: allBoards = [] } = useBoards(goal?.teamId ?? 0);
  const remove = useDeleteGoal(goal?.teamId ?? 0, goalId);
  const boardDetails = useQueries({
    queries: (goal?.boardIds ?? []).map((id) => ({ queryKey: keys.board(id), queryFn: () => api.boards.get(id) })),
  });
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (error && !goal) return <QueryFailed error={error} what="goal" back={{ to: "/goals", label: "All goals" }} onRetry={() => void refetch()} />;
  if (isLoading || !goal) return <PageLoading />;

  const boards = allBoards.filter((b) => goal.boardIds.includes(b.id));
  const tasks = linkedTasks(goal, boardDetails);

  return (
    <Page>
      <PageHeader
        title={goal.title}
        description={goal.targetOn ? `Target ${formatLong(goal.targetOn)}` : "No target date"}
        crumbs={[{ label: "Goals", to: "/goals" }]}
        actions={
          <PermissionGate permission="goals.manage">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil /> Edit</Button>
            <Button variant="ghost" size="icon-sm" onClick={() => setDeleting(true)} aria-label="Delete goal"><Trash2 /></Button>
          </PermissionGate>
        }
      />
      <PageBody className="space-y-5">
          <div className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={goal.status} />
            </div>
            <ProgressBar progress={goal.progress} color={goal.color} />
            {goal.description ? <Markdown text={goal.description} /> : null}
          </div>
          <Section title="Boards" description="All tasks on these boards count towards the goal.">
            {boards.length === 0 ? (
              <p className="px-4 py-3 text-[13px] text-muted-foreground">No boards linked. Edit the goal to add some.</p>
            ) : (
              <ul className="divide-y">
                {boards.map((b) => (
                  <li key={b.id}>
                    <Link to={`/boards/${b.id}`} className={cn("flex items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-muted/60", clickable, "focus-visible:ring-inset focus-visible:ring-offset-0")}>
                      <span className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: b.color }} />
                      <span className="min-w-0 flex-1 truncate font-medium">{b.name}</span>
                      <span className="text-[12px] tabular text-muted-foreground">{b.key}</span>
                      <span className="hidden text-[12px] tabular text-muted-foreground sm:block">
                        {b.openTasks} open, {b.doneTasks} done
                      </span>
                      <OpenHint label="Open board" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Tasks" description="Tasks linked to this goal directly or through its boards.">
            {tasks.length === 0 ? (
              <p className="px-4 py-3 text-[13px] text-muted-foreground">No tasks yet. Pick this goal on a task to link it.</p>
            ) : (
              <ul className="divide-y">
                {tasks.map((t, i) => (
                  <TaskRow key={t.id} task={t} index={i} board={boards.find((b) => b.id === t.boardId)} onOpen={() => navigate(`/boards/${t.boardId}?task=${t.id}`)} />
                ))}
              </ul>
            )}
          </Section>
      </PageBody>
      <FormSheet open={editing} onOpenChange={setEditing} title="Edit goal">
        <GoalForm team={goal.teamId} goal={goal} boards={allBoards} onDone={() => setEditing(false)} />
      </FormSheet>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${goal.title}?`}
        description="Tasks and boards stay; they're just no longer linked to it."
        confirmLabel="Delete goal"
        destructive
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate("/goals") })}
      />
    </Page>
  );
}

// The goal's tasks as far as its boards have loaded them: those linked directly first, then the rest of each board.
function linkedTasks(goal: Goal, boards: UseQueryResult<Board>[]): Task[] {
  const all = boards.flatMap((b) => b.data?.tasks ?? []);
  const direct = all.filter((t) => t.goalId === goal.id);

  return [...direct, ...all.filter((t) => t.goalId !== goal.id)];
}
