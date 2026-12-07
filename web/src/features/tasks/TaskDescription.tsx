import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/Markdown";

export function TaskDescription({ value, editable, onSave }: { value: string; editable: boolean; onSave: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const [synced, setSynced] = useState(value);

  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }

  if (editing) {
    return (
      <div className="space-y-2">
        <Textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-40" placeholder="Context, acceptance criteria, links. **bold**, `code` and - lists work." />
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { onSave(draft); setEditing(false); }}>Save</Button>
          <Button size="sm" variant="ghost" onClick={() => { setDraft(value); setEditing(false); }}>Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <button
      disabled={!editable}
      onClick={() => setEditing(true)}
      className="block w-full rounded-lg border border-transparent p-2 -mx-2 text-left hover:border-border disabled:hover:border-transparent"
    >
      {value.trim() ? <Markdown text={value} /> : <span className="text-[13px] text-muted-foreground">{editable ? "Add a description…" : "No description."}</span>}
    </button>
  );
}
