import { useState, type FormEvent } from "react";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateTeam } from "@/features/teams/hooks";
import { useMe } from "@/features/auth/useMe";

export function CreateFirstTeam() {
  const [name, setName] = useState("");
  const create = useCreateTeam();
  const { data: me } = useMe();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(name);
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Users className="size-6" />
        </span>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">Start a team</h1>
          <p className="text-[13px] text-muted-foreground">
            Boards, goals and weekly plans all live inside a team.{" "}
            {me && !me.emailVerified
              ? "Name yours to start. Invitations to other teams appear once your email is verified."
              : "Name yours, or accept an invitation above."}
          </p>
        </div>
        <div className="flex gap-2">
          <Input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Team name" />
          <Button type="submit" disabled={create.isPending || !name.trim()}>
            Create
          </Button>
        </div>
      </form>
    </div>
  );
}
