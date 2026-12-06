import type { BoardStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

export const boardStatuses: { value: BoardStatus; label: string; hint: string; dot: string; badge: "fern" | "saffron" | "muted" }[] = [
  { value: "active", label: "Active", hint: "Work is happening here", dot: "bg-fern", badge: "fern" },
  { value: "on_hold", label: "On hold", hint: "Paused; still visible to the team", dot: "bg-saffron", badge: "saffron" },
  { value: "completed", label: "Completed", hint: "Finished; kept for reference", dot: "bg-muted-foreground", badge: "muted" },
];

export function BoardStatusBadge({ status }: { status: BoardStatus }) {
  const look = boardStatuses.find((s) => s.value === status) ?? boardStatuses[0];
  return <Badge variant={look.badge}>{look.label}</Badge>;
}
