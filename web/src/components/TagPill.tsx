import type { Tag } from "@/lib/types";
import { cn } from "@/lib/utils";

export function TagPill({ tag, className }: { tag: Pick<Tag, "name" | "color">; className?: string }) {
  return (
    <span
      className={cn("inline-flex max-w-32 items-center gap-1 truncate rounded-full px-1.5 py-px text-[11px] font-medium", className)}
      style={{ backgroundColor: `${tag.color}1f`, color: tag.color }}
    >
      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
      <span className="truncate">{tag.name}</span>
    </span>
  );
}
