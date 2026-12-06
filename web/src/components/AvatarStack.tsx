import { Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { Assignee } from "@/lib/types";

export function AvatarStack({ people, max = 3 }: { people: Assignee[]; max?: number }) {
  const ordered = [...people].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  const shown = ordered.slice(0, max);
  const extra = ordered.length - shown.length;

  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((p) => (
        <span key={p.userId} className="relative">
          <Avatar name={p.name} color={p.avatarColor} size="xs" ring />
          {p.isPrimary && ordered.length > 1 ? (
            <Star className="absolute -top-1 -right-1 size-2.5 fill-saffron text-saffron" aria-label="Primary owner" />
          ) : null}
        </span>
      ))}
      {extra > 0 ? (
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-muted text-[9px] font-semibold ring-2 ring-card">+{extra}</span>
      ) : null}
    </div>
  );
}
