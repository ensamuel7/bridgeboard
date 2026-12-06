import type { Team } from "@/lib/types";

export type Permission =
  | "team.manage"
  | "members.manage"
  | "roles.manage"
  | "boards.create"
  | "boards.manage"
  | "tasks.create"
  | "tasks.update"
  | "tasks.move"
  | "tasks.delete"
  | "comments.create"
  | "tags.manage"
  | "goals.manage"
  | "sprints.manage"
  | "webhooks.manage"
  | "audit.view";

export function allows(granted: string[], ability: string): boolean {
  return granted.some((g) => g === "*" || g === ability || (g.endsWith(".*") && ability.startsWith(g.slice(0, -1))));
}

export function can(team: Team | null | undefined, ability: Permission): boolean {
  return !!team && allows(team.permissions, ability);
}
