import { Columns3, Goal, KanbanSquare, KeyRound, Mail, ShieldCheck, SquareCheck, Tag, Timer, Users, Webhook, type LucideIcon } from "lucide-react";

export interface Family {
  key: string;
  label: string;
  icon: LucideIcon;
  tone: string;
}

export const families: Record<string, Family> = {
  team: { key: "team", label: "Team", icon: Users, tone: "bg-accent text-accent-foreground" },
  member: { key: "member", label: "Members", icon: Users, tone: "bg-[#ede9fe] text-[#6d28d9] dark:bg-[#2e2357] dark:text-[#c4b5fd]" },
  invitation: { key: "invitation", label: "Invitations", icon: Mail, tone: "bg-[#e0f2fe] text-[#0369a1] dark:bg-[#0c2a40] dark:text-[#7dd3fc]" },
  role: { key: "role", label: "Roles", icon: ShieldCheck, tone: "bg-saffron-soft text-[#9a5b00] dark:text-saffron" },
  board: { key: "board", label: "Boards", icon: KanbanSquare, tone: "bg-accent text-accent-foreground" },
  column: { key: "column", label: "Columns", icon: Columns3, tone: "bg-muted text-muted-foreground" },
  task: { key: "task", label: "Tasks", icon: SquareCheck, tone: "bg-muted text-muted-foreground" },
  sprint: { key: "sprint", label: "Sprints", icon: Timer, tone: "bg-fern-soft text-fern" },
  goal: { key: "goal", label: "Goals", icon: Goal, tone: "bg-fern-soft text-fern" },
  tag: { key: "tag", label: "Tags", icon: Tag, tone: "bg-muted text-muted-foreground" },
  webhook: { key: "webhook", label: "Webhooks", icon: Webhook, tone: "bg-[#fce7f3] text-[#be185d] dark:bg-[#3d1630] dark:text-[#f9a8d4]" },
};

export const fallbackFamily: Family = { key: "other", label: "Other", icon: KeyRound, tone: "bg-muted text-muted-foreground" };

// What each action did, as the verb in "Ada archived the board Platform API".
export const verbs: Record<string, { verb: string; noun: string; label: string }> = {
  "team.renamed": { verb: "renamed", noun: "the team to", label: "Team renamed" },
  "member.joined": { verb: "joined", noun: "the team", label: "Member joined" },
  "member.role_changed": { verb: "changed the role of", noun: "", label: "Member role changed" },
  "member.removed": { verb: "removed", noun: "", label: "Member removed" },
  "invitation.sent": { verb: "invited", noun: "", label: "Invitation sent" },
  "invitation.revoked": { verb: "cancelled the invitation for", noun: "", label: "Invitation cancelled" },
  "role.created": { verb: "created", noun: "the role", label: "Role created" },
  "role.updated": { verb: "updated", noun: "the role", label: "Role updated" },
  "role.deleted": { verb: "deleted", noun: "the role", label: "Role deleted" },
  "board.created": { verb: "created", noun: "the board", label: "Board created" },
  "board.status_changed": { verb: "changed the status of", noun: "the board", label: "Board status changed" },
  "board.archived": { verb: "archived", noun: "the board", label: "Board archived" },
  "board.restored": { verb: "restored", noun: "the board", label: "Board restored" },
  "column.deleted": { verb: "deleted", noun: "the column", label: "Column deleted" },
  "task.deleted": { verb: "deleted", noun: "the task", label: "Task deleted" },
  "sprint.created": { verb: "created", noun: "", label: "Sprint created" },
  "sprint.completed": { verb: "completed", noun: "", label: "Sprint completed" },
  "sprint.deleted": { verb: "deleted", noun: "", label: "Sprint deleted" },
  "goal.created": { verb: "created", noun: "the goal", label: "Goal created" },
  "goal.deleted": { verb: "deleted", noun: "the goal", label: "Goal deleted" },
  "tag.deleted": { verb: "deleted", noun: "the tag", label: "Tag deleted" },
  "webhook.created": { verb: "added", noun: "the webhook", label: "Webhook added" },
  "webhook.deleted": { verb: "deleted", noun: "the webhook", label: "Webhook deleted" },
};

export function familyOf(action: string): Family {
  return families[action.split(".")[0]] ?? fallbackFamily;
}

export function isRemoval(action: string): boolean {
  return action.endsWith(".deleted") || action === "member.removed" || action === "invitation.revoked";
}

export const deadly = <T extends { action: string }>(entries: T[]) => entries.filter((e) => isRemoval(e.action) || e.action === "board.archived");

