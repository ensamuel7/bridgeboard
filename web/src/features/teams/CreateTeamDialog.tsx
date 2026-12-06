import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateTeam } from "@/features/teams/hooks";

export function CreateTeamDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [name, setName] = useState("");
  const create = useCreateTeam();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(name, { onSuccess: () => { setName(""); onOpenChange(false); } });
  };

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="New team" description="You'll be its owner, and can invite people once it exists.">
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Team name" htmlFor="team-name">
            <Input id="team-name" autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Platform squad" />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={create.isPending || !name.trim()}>
              Create team
            </Button>
          </div>
        </form>
    </FormSheet>
  );
}
