import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { uuid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormSheet } from "@/components/FormSheet";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";

export function NewTaskSheet({ open, onOpenChange, boardId }: { open: boolean; onOpenChange: (open: boolean) => void; boardId?: number }) {
  const { data: boards = [] } = useBoards(useTeamId());
  const navigate = useNavigate();
  const [board, setBoard] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const chosen = board ?? (boardId ? String(boardId) : boards[0] ? String(boards[0].id) : null);
  const create = useMutation({
    mutationFn: () => api.tasks.create(Number(chosen), { title, clientId: uuid() }),
    onSuccess: (task) => {
      toast.success(`Created ${task.key}`, { action: { label: "Open", onClick: () => navigate(`/boards/${task.boardId}?task=${task.id}`) } });
      setTitle("");
      onOpenChange(false);
    },
    onError: toastError,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (chosen && title.trim()) create.mutate();
  };

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="New task" description="It goes into the board's first column.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Board">
          <Combobox
            aria-label="Board"
            value={chosen}
            onChange={setBoard}
            searchPlaceholder="Find a board"
            options={boards.map((b) => ({ value: String(b.id), label: b.name, hint: b.key, icon: <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: b.color }} /> }))}
          />
        </Field>
        <Field label="Title" htmlFor="new-task-title">
          <Input id="new-task-title" autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" disabled={create.isPending || !chosen}>
            Create task
          </Button>
        </div>
      </form>
    </FormSheet>
  );
}
