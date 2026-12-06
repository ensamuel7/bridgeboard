import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Plus } from "lucide-react";
import type { Board, Column } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCreateTask } from "@/features/tasks/hooks";

export function QuickAdd({ board, column }: { board: Board; column: Column }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const create = useCreateTask(board);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = title.trim();

    if (!text) return;
    create.mutate({ title: text, columnId: column.id });
    setTitle("");
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }

    if (e.key === "Escape") setOpen(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
        <Plus className="size-3.5" /> Add task
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-1.5">
      <Textarea autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={onKey} placeholder="What needs doing?" className="min-h-16 resize-none rounded-lg text-[13px] shadow-sm" />
      <div className="flex gap-1.5">
        <Button type="submit" size="sm">Add</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
