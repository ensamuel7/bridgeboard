import { useState, type FormEvent } from "react";
import type { Board, Goal, GoalStatus } from "@/lib/types";
import { swatches } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MultiCombobox } from "@/components/ui/combobox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ColorPicker } from "@/components/ColorPicker";
import { statuses } from "@/features/goals/GoalBits";
import { useSaveGoal } from "@/features/goals/hooks";

export function GoalForm({ team, goal, boards, onDone }: { team: number; goal?: Goal; boards: Board[]; onDone: () => void }) {
  const save = useSaveGoal(team, goal?.id);
  const [title, setTitle] = useState(goal?.title ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? "on_track");
  const [targetOn, setTargetOn] = useState(goal?.targetOn ?? "");
  const [color, setColor] = useState(goal?.color ?? swatches[5]);
  const [boardIds, setBoardIds] = useState<number[]>(goal?.boardIds ?? []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ title, description, status, targetOn: targetOn || null, color, boardIds }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Goal" htmlFor="goal-title">
        <Input id="goal-title" autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Launch the self-serve plan" />
      </Field>
      <Field label="Why it matters" htmlFor="goal-description">
        <Textarea id="goal-description" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-16" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status">
          <Select value={status} onValueChange={(v) => setStatus(v as GoalStatus)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {statuses.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Target date" htmlFor="goal-target">
          <Input id="goal-target" type="date" value={targetOn} onChange={(e) => setTargetOn(e.target.value)} />
        </Field>
      </div>
      <Field label="Colour" group>
        <ColorPicker value={color} onChange={setColor} />
      </Field>
      {boards.length > 0 ? (
        <Field label="Boards that count towards it" hint="Every task on these boards adds to the goal's progress.">
          <MultiCombobox
            aria-label="Boards"
            placeholder="No boards yet"
            searchPlaceholder="Find a board"
            values={boardIds.map(String)}
            onChange={(next) => setBoardIds(next.map(Number))}
            options={boards.map((b) => ({ value: String(b.id), label: b.name, hint: b.key, icon: <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: b.color }} /> }))}
          />
        </Field>
      ) : null}
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>{goal ? "Save goal" : "Create goal"}</Button>
      </div>
    </form>
  );
}
