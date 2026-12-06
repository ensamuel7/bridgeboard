import { useRef, useState, type DragEvent } from "react";
import { Download, FileText, Image as ImageIcon, Paperclip, Trash2, Upload } from "lucide-react";
import { api, downloadAttachment } from "@/lib/api";
import { formatAgo } from "@/lib/dates";
import { toastError } from "@/lib/errors";
import type { Attachment, TaskDetail } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/Spinner";
import { useTaskDetailMutation } from "@/features/tasks/hooks";
import { AttachmentImages, isImage } from "@/features/tasks/AttachmentImages";

const LIMIT = 20 * 1024 * 1024;

function AttachmentRow({ attachment, editable, onRemove }: { attachment: Attachment; editable: boolean; onRemove: () => void }) {
  const Icon = attachment.mime.startsWith("image/") ? ImageIcon : FileText;

  return (
    <li className="group flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2">
      <Icon className="size-4 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{attachment.name}</p>
        <p className="text-[11px] text-muted-foreground">
          {formatBytes(attachment.size)}, {attachment.uploader.name}, {formatAgo(attachment.createdAt)}
        </p>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label={`Download ${attachment.name}`} onClick={() => downloadAttachment(attachment).catch(toastError)}>
        <Download />
      </Button>
      {editable ? (
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${attachment.name}`} onClick={onRemove}>
          <Trash2 />
        </Button>
      ) : null}
    </li>
  );
}

export function TaskAttachments({ task, editable }: { task: TaskDetail; editable: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const upload = useTaskDetailMutation(task.id, (file: File) => api.tasks.upload(task.id, file), "File attached");
  const remove = useTaskDetailMutation(task.id, (id: number) => api.tasks.removeAttachment(id));

  const send = (files: FileList | null) => {
    for (const file of Array.from(files ?? [])) {
      if (file.size > LIMIT) toastError(new Error(`${file.name} is over 20 MB.`));
      else upload.mutate(file);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    send(e.dataTransfer.files);
  };

  return (
    <div className="space-y-2">
      <AttachmentImages images={task.attachments.filter(isImage)} />
      {task.attachments.length > 0 ? (
        <ul className="space-y-1.5">
          {task.attachments.map((a) => (
            <AttachmentRow key={a.id} attachment={a} editable={editable} onRemove={() => remove.mutate(a.id)} />
          ))}
        </ul>
      ) : null}
      {editable ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={cn("flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-4 text-[13px] text-muted-foreground", over && "border-primary bg-accent text-accent-foreground")}
        >
          {upload.isPending ? <Spinner /> : <Upload className="size-4" />}
          <span>Drop files here or</span>
          <button className="font-medium text-primary hover:underline" onClick={() => input.current?.click()}>
            choose files
          </button>
          <input ref={input} type="file" multiple hidden onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
        </div>
      ) : task.attachments.length === 0 ? (
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><Paperclip className="size-4" /> No files.</p>
      ) : null}
    </div>
  );
}
