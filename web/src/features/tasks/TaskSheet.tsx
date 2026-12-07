import { useState, type ReactNode } from "react";
import { MoreHorizontal, Trash2, X } from "lucide-react";
import type { Board, Id, TaskDetail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatAgo } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useCan } from "@/components/PermissionGate";
import { PageLoading } from "@/components/Spinner";
import { useMembers, useTags } from "@/features/teams/hooks";
import { useGoals } from "@/features/goals/hooks";
import { useSprints } from "@/features/sprints/hooks";
import { useDeleteTask, useTask, useUpdateTask } from "@/features/tasks/hooks";
import { TaskFields } from "@/features/tasks/TaskFields";
import { TaskPeople } from "@/features/tasks/TaskPeople";
import { TaskTags } from "@/features/tasks/TaskTags";
import { TaskDescription } from "@/features/tasks/TaskDescription";
import { TaskComments } from "@/features/tasks/TaskComments";
import { TaskAttachments } from "@/features/tasks/TaskAttachments";
import { TaskActivity } from "@/features/tasks/TaskActivity";
import { topOf, useStatusChange } from "@/features/boards/StatusChange";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function TitleEditor({ value, editable, onSave }: { value: string; editable: boolean; onSave: (title: string) => void }) {
  const [draft, setDraft] = useState(value);

  const [synced, setSynced] = useState(value);

  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }

  const commit = () => {
    if (draft.trim() && draft !== value) onSave(draft.trim());
    else setDraft(value);
  };

  return (
    <textarea
      value={draft}
      readOnly={!editable}
      rows={1}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }

        if (e.key === "Escape") {
          e.stopPropagation();
          setDraft(value);
          requestAnimationFrame(() => (e.target as HTMLTextAreaElement).blur());
        }
      }}
      title={editable ? "Click to edit the title" : undefined}
      className={cn(
        "field-sizing-content -mx-2 w-[calc(100%+1rem)] resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 text-xl leading-snug font-semibold tracking-tight outline-none",
        editable && "hover:bg-muted/60 focus:border-ring focus:bg-card",
      )}
      aria-label="Title"
    />
  );
}

function TaskBody({ task, board, onClose }: { task: TaskDetail; board: Board; onClose: () => void }) {
  const can = useCan();
  const update = useUpdateTask(task);
  const remove = useDeleteTask(task);
  const { data: members = [] } = useMembers(board.teamId);
  const { data: tags = [] } = useTags(board.teamId);
  const { data: goals = [] } = useGoals(board.teamId);
  const { data: sprints = [] } = useSprints(board.teamId);
  const [deleting, setDeleting] = useState(false);
  const status = useStatusChange(board, { stacked: true });
  const editable = can("tasks.update");
  const column = board.columns?.find((c) => c.id === task.columnId);

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-b px-4 text-[12.5px] text-muted-foreground sm:px-6">
        <span className="size-2 rounded-[3px]" style={{ backgroundColor: board.color }} />
        <span>{board.name}</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="font-medium text-foreground tabular">{task.key}</span>
        {column ? (
          <span className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-[12px]">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: column.color }} /> {column.name}
          </span>
        ) : null}
        <span className="hidden sm:inline">Updated {formatAgo(task.updatedAt)}</span>
        <span className="flex-1" />
        {can("tasks.delete") ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Task actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem destructive onSelect={() => setDeleting(true)}>
                <Trash2 /> Delete task
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <SheetClose asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Close">
            <X />
          </Button>
        </SheetClose>
      </div>

      <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        <div className="scrollbar-thin min-w-0 md:flex-1 md:overflow-y-auto">
          <div className="space-y-7 px-4 py-5 sm:px-6">
            <SheetTitle asChild>
              <div>
                <TitleEditor value={task.title} editable={editable} onSave={(title) => update.mutate({ title })} />
              </div>
            </SheetTitle>
            <SheetDescription className="sr-only">Task details for {task.key}</SheetDescription>
            <TaskDescription value={task.description} editable={editable} onSave={(description) => update.mutate({ description })} />
            <Block title="Files">
              <TaskAttachments task={task} editable={editable} />
            </Block>
            <Tabs defaultValue="comments">
              <TabsList>
                <TabsTrigger value="comments">Comments {task.comments.length > 0 ? task.comments.length : ""}</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>
              <TabsContent value="comments" className="pt-4">
                <TaskComments task={task} canComment={can("comments.create")} />
              </TabsContent>
              <TabsContent value="history" className="pt-4">
                <TaskActivity taskId={task.id} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
        <aside className="scrollbar-thin shrink-0 space-y-6 border-t bg-muted/40 px-4 py-5 md:w-[320px] md:overflow-y-auto md:border-t-0 md:border-l">
          <TaskFields
            task={task}
            board={board}
            goals={goals}
            sprints={sprints}
            editable={editable}
            canMove={can("tasks.move")}
            onChange={(changes) => update.mutate(changes)}
            onStatus={(columnId) => status.ask({ task, columnId, position: topOf(board, columnId, task.id) })}
          />
          <div className="space-y-5 border-t pt-5">
            <TaskPeople task={task} members={members} editable={editable} />
            <TaskTags task={task} tags={tags} editable={editable} />
          </div>
        </aside>
      </div>

      {status.sheet}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${task.key}?`}
        description="The task, its comments, files and history are removed for everyone."
        confirmLabel="Delete task"
        destructive
        onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
      />
    </>
  );
}

export function TaskSheet({ taskId, board, onClose }: { taskId: Id | null; board: Board; onClose: () => void }) {
  const { data: task, isLoading } = useTask(taskId);
  useDocumentTitle(taskId && task ? `${task.key} ${task.title}` : undefined);

  return (
    <Sheet open={!!taskId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent aria-describedby={undefined} className="max-w-[min(64rem,100vw)]" onOpenAutoFocus={(e) => e.preventDefault()}>
        {isLoading || !task ? (
          <>
            <SheetTitle className="sr-only">Loading task</SheetTitle>
            <PageLoading />
          </>
        ) : (
          <TaskBody task={task} board={board} onClose={onClose} />
        )}
      </SheetContent>
    </Sheet>
  );
}
