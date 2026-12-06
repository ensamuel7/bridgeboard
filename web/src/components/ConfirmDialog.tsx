import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  withNote?: boolean;
  onConfirm: (note: string) => void;
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, destructive, withNote, onConfirm }: ConfirmDialogProps) {
  const [note, setNote] = useState("");

  const close = (next: boolean) => {
    if (!next) setNote("");
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={close}>
      <AlertDialogContent>
        <div className="space-y-1.5">
          <AlertDialogTitle className="text-base font-semibold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-muted-foreground">{description}</AlertDialogDescription>
        </div>
        {withNote ? (
          <Textarea autoFocus placeholder="Add a note for the history (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-16" />
        ) : null}
        <div className="flex justify-end gap-2">
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction destructive={destructive} onClick={() => onConfirm(note.trim())}>
            {confirmLabel}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
