import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatAgo } from "@/lib/dates";
import type { TaskDetail } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/Markdown";
import { useMe } from "@/features/auth/useMe";
import { useAddComment, useTaskDetailMutation } from "@/features/tasks/hooks";

export function TaskComments({ task, canComment }: { task: TaskDetail; canComment: boolean }) {
  const { data: me } = useMe();
  const [body, setBody] = useState("");
  const add = useAddComment(task.id);
  const remove = useTaskDetailMutation(task.id, (id: number) => api.tasks.removeComment(id));

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (!body.trim()) return;
    add.mutate(body.trim());
    setBody("");
  };

  return (
    <div className="space-y-3">
      {task.comments.map((c) => (
        <div key={c.id} className="group flex gap-2.5">
          <Avatar name={c.author.name} color={c.author.avatarColor} size="sm" className="mt-0.5" />
          <div className="min-w-0 flex-1 rounded-lg bg-muted/60 px-3 py-2">
            <p className="flex items-center gap-2 text-xs">
              <span className="font-semibold">{c.author.name}</span>
              <span className="text-muted-foreground">{c.id < 0 ? "sending…" : formatAgo(c.createdAt)}</span>
              <span className="flex-1" />
              {c.author.id === me?.id && c.id > 0 ? (
                <button onClick={() => remove.mutate(c.id)} className="opacity-0 group-hover:opacity-100" aria-label="Delete comment">
                  <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                </button>
              ) : null}
            </p>
            <Markdown text={c.body} />
          </div>
        </div>
      ))}
      {canComment ? (
        <form onSubmit={submit} className="flex gap-2.5">
          <Avatar name={me?.name ?? "?"} color={me?.avatarColor} size="sm" className="mt-0.5" />
          <div className="flex-1 space-y-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === "Enter" && submit(e)}
              placeholder="Write a comment. Ctrl or Cmd + Enter sends it."
              className="min-h-16"
            />
            <Button type="submit" size="sm" disabled={!body.trim()}>
              Comment
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
