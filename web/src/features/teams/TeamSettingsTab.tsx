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
import { DemoLocked } from "@/features/demo/DemoNote";
import { useDemo } from "@/features/demo/useDemo";
import { useMembers, useTeamMutation } from "@/features/teams/hooks";

export function TeamSettingsTab({ team }: { team: Team }) {
  const [name, setName] = useState(team.name);
  const [deleting, setDeleting] = useState(false);
  const queries = useQueryClient();
  const { data: members = [] } = useMembers(team.id);
  const owner = members.find((m) => m.userId === team.ownerId);
  const locked = useDemo().isAccount(owner?.email);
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
            <Input value={name} disabled={locked} onChange={(e) => setName(e.target.value)} className="w-72" />
          </Field>
          <DemoLocked locked={locked}>
            <Button type="submit" disabled={locked || rename.isPending || name === team.name || !name.trim()}>
              Save
            </Button>
          </DemoLocked>
        </form>
      </Section>
      <Section title="Delete team" description="Removes every board, task, goal and webhook in it. This can't be undone." className="border-rose/40">
        <div className="p-4">
          <DemoLocked locked={locked}>
            <Button variant="destructive" disabled={locked} onClick={() => setDeleting(true)}>
              Delete {team.name}
            </Button>
          </DemoLocked>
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
