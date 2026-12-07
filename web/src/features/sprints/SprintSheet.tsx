import { useState, type FormEvent } from "react";
import { addDays, mondayOf, parseDate, toIsoDate } from "@/lib/dates";
import { fieldError } from "@/lib/errors";
import type { Sprint } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormSheet } from "@/components/FormSheet";
import { useSaveSprint } from "@/features/sprints/hooks";

interface SprintSheetProps {
  team: number;
  sprint?: Sprint;
  after?: Sprint;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function defaults(after?: Sprint) {
  const start = after ? mondayOf(addDays(parseDate(after.endsOn), 3)) : mondayOf(new Date());
  return { startsOn: toIsoDate(start), endsOn: toIsoDate(addDays(start, 11)) };
}

export function SprintSheet({ team, sprint, after, open, onOpenChange }: SprintSheetProps) {
  const save = useSaveSprint(team, sprint);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");

  const [wasOpen, setWasOpen] = useState(false);

  // Filled when the sheet opens, not whenever the sprint list refetches, so typing is never reset.
  if (open !== wasOpen) {
    setWasOpen(open);

    if (open) {
      const d = defaults(after);
      setName(sprint?.name ?? "");
      setGoal(sprint?.goal ?? "");
      setStartsOn(sprint?.startsOn ?? d.startsOn);
      setEndsOn(sprint?.endsOn ?? d.endsOn);
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ name, goal, startsOn, endsOn }, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title={sprint ? `Edit ${sprint.name}` : "New sprint"} description="A sprint spans the team's boards. Put tasks in it from the task sheet.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Name" htmlFor="sprint-name" error={fieldError(save.error, "name")}>
          <Input id="sprint-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Sprint 14" />
        </Field>
        <Field label="Sprint goal" htmlFor="sprint-goal" hint="One sentence the team agrees on">
          <Textarea id="sprint-goal" value={goal} onChange={(e) => setGoal(e.target.value)} className="min-h-16" placeholder="Ship the self-serve billing flow" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts" htmlFor="sprint-start" error={fieldError(save.error, "startsOn")}>
            <Input id="sprint-start" type="date" required value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
          </Field>
          <Field label="Ends" htmlFor="sprint-end" error={fieldError(save.error, "endsOn")}>
            <Input id="sprint-end" type="date" required min={startsOn} value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" disabled={save.isPending}>
            {sprint ? "Save sprint" : "Create sprint"}
          </Button>
        </div>
      </form>
    </FormSheet>
  );
}
