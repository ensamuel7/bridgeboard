import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { toastError } from "@/lib/errors";
import type { Board, Column, Id, Task } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSheet } from "@/components/FormSheet";
import { useMoveTask } from "@/features/tasks/hooks";
import { positionAt, sortByPosition } from "@/features/boards/position";

export interface StatusChangeRequest {
  task: Pick<Task, "id" | "key" | "title" | "columnId">;
  columnId: Id;
  position: number;
}

function ColumnChip({ column }: { column?: Column }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2 rounded-lg border bg-card px-3 py-2 text-[13px] font-medium">
      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: column?.color ?? "#64748b" }} />
      <span className="truncate">{column?.name ?? "Unknown"}</span>
    </span>
  );
}

interface StatusChangeSheetProps {
  board: Board;
  request: StatusChangeRequest | null;
  stacked?: boolean;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}

function StatusChangeSheet({ board, request, stacked, onCancel, onConfirm }: StatusChangeSheetProps) {
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const from = board.columns?.find((c) => c.id === request?.task.columnId);
  const to = board.columns?.find((c) => c.id === request?.columnId);

  const finish = (confirmed: boolean) => {
    if (!confirmed) {
      onCancel();
      setNote("");
      return;
    }

    // A brief tick before the sheet slides away, so the move feels acknowledged.
    setDone(true);
    setTimeout(() => {
      onConfirm(note.trim());
      setNote("");
      setDone(false);
    }, 280);
  };

  return (
    <FormSheet
      open={!!request}
      stacked={stacked}
      onOpenChange={(open) => !open && !done && finish(false)}
      title="Change status?"
      description="Every status change is confirmed and kept in the task's history."
      footer={
        <>
          <Button variant="outline" disabled={done} onClick={() => finish(false)}>Cancel</Button>
          <Button onClick={() => finish(true)} disabled={done} className={done ? "bg-fern text-white disabled:opacity-100" : undefined}>
            {done ? (
              <>
                <Check className="animate-check" strokeWidth={3} /> Moved
              </>
            ) : (
              "Confirm move"
            )}
          </Button>
        </>
      }
    >
      {request ? (
        <div className="space-y-5">
          <div className="rounded-lg bg-muted px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground tabular">{request.task.key}</p>
            <p className="text-[13px] font-medium">{request.task.title}</p>
          </div>
          <div className="flex items-center gap-2">
            <ColumnChip column={from} />
            <ArrowRight className={done ? "size-4 shrink-0 translate-x-1 text-fern transition-transform duration-200" : "size-4 shrink-0 text-muted-foreground transition-transform duration-200"} />
            <ColumnChip column={to} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="move-note">Note (optional)</Label>
            <Textarea id="move-note" autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why it's moving, or what the next person should know" className="min-h-24" />
          </div>
        </div>
      ) : null}
    </FormSheet>
  );
}

// A task moved by its status rather than dragged goes to the top of its new column: the top is always loaded, the end may not be.
export function topOf(board: Board, columnId: Id, exceptTaskId?: Id): number {
  const column = sortByPosition((board.tasks ?? []).filter((t) => t.columnId === columnId && t.id !== exceptTaskId));
  return positionAt(column, 0);
}

export function useStatusChange(board: Board, options: { stacked?: boolean } = {}) {
  const move = useMoveTask(board.id);
  const [request, setRequest] = useState<StatusChangeRequest | null>(null);

  const confirm = (note: string) => {
    if (!request) return;

    move.mutate({ taskId: request.task.id, columnId: request.columnId, position: request.position, confirmed: true, note: note || undefined }, { onError: toastError });
    setRequest(null);
  };

  const sheet = <StatusChangeSheet board={board} request={request} stacked={options.stacked} onCancel={() => setRequest(null)} onConfirm={confirm} />;

  return { ask: setRequest, sheet, move };
}
