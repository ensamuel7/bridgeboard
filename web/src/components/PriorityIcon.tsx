import { AlertTriangle, ChevronDown, ChevronUp, Equal } from "lucide-react";
import type { Priority } from "@/lib/types";
import { cn } from "@/lib/utils";

export const priorities: { value: Priority; label: string }[] = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const look: Record<Priority, { icon: typeof Equal; className: string }> = {
  urgent: { icon: AlertTriangle, className: "text-rose" },
  high: { icon: ChevronUp, className: "text-saffron" },
  medium: { icon: Equal, className: "text-primary" },
  low: { icon: ChevronDown, className: "text-muted-foreground" },
};

export function PriorityIcon({ priority, className }: { priority: Priority; className?: string }) {
  const { icon: Icon, className: tone } = look[priority] ?? look.medium;
  return <Icon aria-label={`${priority} priority`} className={cn("size-3.5 shrink-0", tone, className)} strokeWidth={2.5} />;
}
