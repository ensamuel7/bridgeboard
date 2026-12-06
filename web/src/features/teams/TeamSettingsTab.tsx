import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import type { Team } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Section } from "@/components/Section";
import { useTeamMutation } from "@/features/teams/hooks";

export function TeamSettingsTab({ team }: { team: Team }) {
  const [name, setName] = useState(team.name);
  const [deleting, setDeleting] = useState(false);
  const queries = useQueryClient();
  const rename = useTeamMutation(team.id, () => api.teams.update(team.id, name), "Team renamed");
  const remove = useTeamMutation(team.id, () => api.teams.remove(team.id), `Deleted ${team.name}`);

  const destroy = () =>
    remove.mutate(undefined, { onSuccess: () => queries.setQueryData<Team[]>(keys.teams, (old = []) => old.filter((t) => t.id !== team.id)) });

  return (
    <div className="space-y-5">
      <Section title="Team name">
        <form
          className="flex items-end gap-2 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            rename.mutate(undefined);
          }}
        >
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} className="w-72" />
          </Field>
          <Button type="submit" disabled={rename.isPending || name === team.name || !name.trim()}>
            Save
          </Button>
        </form>
      </Section>
      <Section title="Delete team" description="Removes every board, task, goal and webhook in it. This can't be undone." className="border-rose/40">
        <div className="p-4">
          <Button variant="destructive" onClick={() => setDeleting(true)}>
            Delete {team.name}
          </Button>
        </div>
      </Section>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${team.name}?`}
        description="Everyone loses access and all of its work is removed."
        confirmLabel="Delete team"
        destructive
        onConfirm={destroy}
      />
    </div>
  );
}
