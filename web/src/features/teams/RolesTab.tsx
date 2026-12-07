import { useMemo, useState } from "react";
import { Lock, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { allows, can } from "@/lib/permissions";
import type { PermissionInfo, Role, Team } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormSheet } from "@/components/FormSheet";
import { Section } from "@/components/Section";
import { usePermissionCatalog, useRoles, useTeamMutation } from "@/features/teams/hooks";

const groupNames: Record<string, string> = {
  team: "Team",
  members: "Members",
  roles: "Roles",
  boards: "Boards",
  tasks: "Tasks",
  comments: "Comments",
  tags: "Tags",
  goals: "Goals",
  webhooks: "Webhooks",
};

function groupCatalog(catalog: PermissionInfo[]) {
  const groups = new Map<string, PermissionInfo[]>();

  for (const permission of catalog) {
    const group = permission.name.split(".")[0];
    groups.set(group, [...(groups.get(group) ?? []), permission]);
  }

  return [...groups.entries()];
}

function PermissionGrid({ catalog, granted, locked, onToggle }: { catalog: PermissionInfo[]; granted: string[]; locked: boolean; onToggle: (name: string, on: boolean) => void }) {
  const groups = useMemo(() => groupCatalog(catalog), [catalog]);

  return (
    <div className="grid gap-4 p-4 sm:grid-cols-2">
      {groups.map(([group, permissions]) => (
        <fieldset key={group} className="space-y-2">
          <legend className="text-xs font-semibold text-muted-foreground">{groupNames[group] ?? group}</legend>
          {permissions.map((p) => (
            <label key={p.name} className={cn("flex items-start gap-2.5 text-[13px]", locked ? "opacity-70" : "cursor-pointer")}>
              <Checkbox checked={allows(granted, p.name)} disabled={locked} onCheckedChange={(on) => onToggle(p.name, on === true)} className="mt-0.5" />
              <span>
                <span className="font-medium">{p.name}</span>
                {p.description ? <span className="block text-xs text-muted-foreground">{p.description}</span> : null}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

// Wildcards are expanded once the role is edited, so unticking one ability of tasks.* keeps the rest.
function expand(granted: string[], catalog: PermissionInfo[]): string[] {
  return catalog.map((p) => p.name).filter((name) => allows(granted, name));
}

interface RoleSheetProps {
  team: Team;
  role: Role | null;
  catalog: PermissionInfo[];
  manage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function RoleSheet({ team, role, catalog, manage, open, onOpenChange }: RoleSheetProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [granted, setGranted] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const save = useTeamMutation(
    team.id,
    () => (role ? api.teams.updateRole(role.id, { name, description, permissions: granted }) : api.teams.createRole(team.id, { name, description, permissions: granted })),
    role ? "Role saved" : "Role created",
  );
  const remove = useTeamMutation(team.id, () => api.teams.removeRole(role?.id ?? 0), "Role deleted");
  const locked = !manage || role?.name === "Owner";
  const renamable = manage && !role?.isSystem;

  const [wasOpen, setWasOpen] = useState(false);

  // Filled when the sheet opens, not whenever the roles refetch, so edits are never reset.
  if (open !== wasOpen) {
    setWasOpen(open);

    if (open) {
      setName(role?.name ?? "");
      setDescription(role?.description ?? "");
      setGranted(role?.permissions ?? ["comments.create"]);
    }
  }

  const toggle = (permission: string, on: boolean) => {
    const current = expand(granted, catalog);
    setGranted(on ? [...current, permission] : current.filter((p) => p !== permission));
  };

  const submit = () => save.mutate(undefined, { onSuccess: () => onOpenChange(false) });

  const description_ =
    role?.name === "Owner"
      ? "The owner can do everything. This role can't be changed."
      : role?.isSystem
        ? "A built-in role. Its permissions can be adjusted."
        : role
          ? "A custom role for this team."
          : "Pick exactly what people with this role may do.";

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={role ? role.name : "New role"}
      description={description_}
      footer={
        <>
          {manage && role && !role.isSystem ? (
            <Button variant="ghost" className="mr-auto text-destructive" onClick={() => setDeleting(true)}>
              <Trash2 /> Delete role
            </Button>
          ) : null}
          {!locked ? (
            <Button disabled={save.isPending || !name.trim()} onClick={submit}>
              {role ? "Save role" : "Create role"}
            </Button>
          ) : null}
        </>
      }
    >
      {renamable ? (
        <div className="grid gap-3 pb-2 sm:grid-cols-2">
          <Field label="Name">
            <Input autoFocus={!role} value={name} onChange={(e) => setName(e.target.value)} placeholder="Contractor" />
          </Field>
          <Field label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What it's for" />
          </Field>
        </div>
      ) : null}
      <div className="-mx-4">
        <PermissionGrid catalog={catalog} granted={granted} locked={locked} onToggle={toggle} />
      </div>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${role?.name}?`}
        description="Members who hold it need another role first."
        confirmLabel="Delete role"
        destructive
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => onOpenChange(false) })}
      />
    </FormSheet>
  );
}

export function RolesTab({ team }: { team: Team }) {
  const { data: roles = [] } = useRoles(team.id);
  const { data: catalog = [] } = usePermissionCatalog();
  const [editing, setEditing] = useState<Role | null>(null);
  const [open, setOpen] = useState(false);
  const manage = can(team, "roles.manage");

  const show = (role: Role | null) => {
    setEditing(role);
    setOpen(true);
  };

  return (
    <Section
      title="Roles"
      description="A role is a set of permissions. Every member holds one role in this team."
      actions={manage ? <Button size="sm" onClick={() => show(null)}><Plus /> New role</Button> : null}
    >
      <ul className="divide-y">
        {roles.map((r) => (
          <li key={r.id}>
            <button onClick={() => show(r)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/50">
              {r.name === "Owner" ? <Lock className="size-4 text-saffron" /> : <ShieldCheck className="size-4 text-primary" />}
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">{r.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{r.description || (r.permissions.includes("*") ? "Everything" : `${r.permissions.length} permissions`)}</span>
              </span>
              {r.isSystem ? <Badge variant="outline">Built-in</Badge> : null}
            </button>
          </li>
        ))}
      </ul>
      <RoleSheet team={team} role={editing} catalog={catalog} manage={manage} open={open} onOpenChange={setOpen} />
    </Section>
  );
}
