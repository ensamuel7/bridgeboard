import { useState, type FormEvent } from "react";
import { MoreHorizontal, UserMinus, UserPlus, X } from "lucide-react";
import { api } from "@/lib/api";
import { formatAgo } from "@/lib/dates";
import { can } from "@/lib/permissions";
import type { Member, Role, Team } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Combobox } from "@/components/ui/combobox";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormSheet } from "@/components/FormSheet";
import { Field } from "@/components/ui/field";
import { Section } from "@/components/Section";
import { useMe } from "@/features/auth/useMe";
import { DemoLocked } from "@/features/demo/DemoNote";
import { useDemo } from "@/features/demo/useDemo";
import { useMembers, useRoles, useTeamInvitations, useTeamMutation } from "@/features/teams/hooks";

function RoleSelect({ roles, value, onChange, disabled }: { roles: Role[]; value: number; onChange: (id: number) => void; disabled?: boolean }) {
  return (
    <Combobox
      aria-label="Role"
      className="h-8 w-40 shrink-0 text-xs"
      disabled={disabled}
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      searchPlaceholder="Find a role"
      options={roles.map((r) => ({ value: String(r.id), label: r.name, hint: r.isSystem ? "built-in" : undefined }))}
    />
  );
}

function MemberRow({ team, member, roles, manage }: { team: Team; member: Member; roles: Role[]; manage: boolean }) {
  const { data: me } = useMe();
  const [removing, setRemoving] = useState(false);
  const changeRole = useTeamMutation(team.id, (roleId: number) => api.teams.changeRole(team.id, member.userId, roleId), `${member.name}'s role changed`);
  const remove = useTeamMutation(team.id, () => api.teams.removeMember(team.id, member.userId), `${member.name} removed`);
  const isOwner = member.userId === team.ownerId;
  const editable = manage && !isOwner && member.userId !== me?.id;
  const locked = useDemo().isAccount(member.email);

  return (
    <li className="flex animate-enter items-center gap-3 px-4 py-2.5">
      <Avatar name={member.name} color={member.avatarColor} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">
          {member.name} {member.userId === me?.id ? <span className="text-muted-foreground">(you)</span> : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>
      {editable ? (
        <DemoLocked locked={locked}>
          <RoleSelect roles={roles} value={member.role.id} onChange={(id) => changeRole.mutate(id)} disabled={locked || changeRole.isPending} />
        </DemoLocked>
      ) : (
        <Badge variant={isOwner ? "saffron" : "muted"}>{member.role.name}</Badge>
      )}
      {editable ? (
        <DropdownMenu>
          <DemoLocked locked={locked}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" disabled={locked} aria-label={`Actions for ${member.name}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
          </DemoLocked>
          <DropdownMenuContent align="end">
            <DropdownMenuItem destructive onSelect={() => setRemoving(true)}>
              <UserMinus /> Remove from team
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="w-7" />
      )}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={`Remove ${member.name}?`}
        description="They lose access to this team's boards straight away. Tasks they own keep their history."
        confirmLabel="Remove"
        destructive
        onConfirm={() => remove.mutate(undefined)}
      />
    </li>
  );
}

function InviteSheet({ team, roles, open, onOpenChange }: { team: Team; roles: Role[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const choices = roles.filter((r) => r.name !== "Owner");
  const memberRole = choices.find((r) => r.name === "Member") ?? choices[choices.length - 1];
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState<number | null>(null);
  const invite = useTeamMutation(team.id, (input: { email: string; roleId: number }) => api.teams.invite(team.id, input), "Invitation sent");
  const chosen = roleId ?? memberRole?.id ?? 0;
  const role = choices.find((r) => r.id === chosen);

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (!chosen) return;
    invite.mutate({ email, roleId: chosen }, { onSuccess: () => { setEmail(""); onOpenChange(false); } });
  };

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Invite to the team" description="They'll see the invitation when they sign in with this email.">
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email" htmlFor="invite-email">
          <Input id="invite-email" type="email" autoFocus required placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Role">
          <RoleSelect roles={choices} value={chosen} onChange={setRoleId} />
        </Field>
        {role ? (
          <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
            {role.description || `${role.name} can: ${role.permissions.join(", ") || "view only"}.`}
          </p>
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" disabled={invite.isPending}>
            Send invitation
          </Button>
        </div>
      </form>
    </FormSheet>
  );
}

function PendingInvitations({ team }: { team: Team }) {
  const { data: invitations = [] } = useTeamInvitations(team.id, true);
  const cancel = useTeamMutation(team.id, (id: number) => api.teams.cancelInvitation(id), "Invitation cancelled");

  if (invitations.length === 0) return null;

  return (
    <Section title="Pending invitations" description="They join when they accept from their own account.">
      <ul className="divide-y">
        {invitations.map((invite) => (
          <li key={invite.id} className="flex items-center gap-3 px-4 py-2.5 text-[13px]">
            <span className="flex-1 truncate">{invite.email}</span>
            <Badge variant="muted">{invite.role.name}</Badge>
            <span className="text-xs text-muted-foreground">{formatAgo(invite.createdAt)}</span>
            <Button variant="ghost" size="icon-sm" aria-label={`Cancel invitation for ${invite.email}`} onClick={() => cancel.mutate(invite.id)}>
              <X />
            </Button>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function MembersTab({ team }: { team: Team }) {
  const { data: members = [] } = useMembers(team.id);
  const { data: roles = [] } = useRoles(team.id);
  const manage = can(team, "members.manage");
  const [inviting, setInviting] = useState(false);
  const demo = useDemo();

  return (
    <div className="space-y-5">
      <Section
        title="Members"
        description="Everyone with access to this team and what their role lets them do."
        actions={
          manage ? (
            <DemoLocked locked={demo.on}>
              <Button size="sm" disabled={demo.on} onClick={() => setInviting(true)}><UserPlus /> Invite people</Button>
            </DemoLocked>
          ) : null
        }
      >
        <ul className="divide-y">
          {members.map((member) => (
            <MemberRow key={member.userId} team={team} member={member} roles={roles} manage={manage} />
          ))}
        </ul>
      </Section>
      <InviteSheet team={team} roles={roles} open={inviting} onOpenChange={setInviting} />
      {manage ? <PendingInvitations team={team} /> : null}
    </div>
  );
}
