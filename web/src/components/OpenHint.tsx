import { Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

// Says "this opens" on rows and cards that are links: shown on hover and keyboard focus, always on touch screens.
export function OpenHint({ label, className }: { label: string; className?: string }) {
  return (
    <Tooltip content={label}>
      <span
        aria-hidden
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 hover:bg-muted hover:text-foreground pointer-coarse:opacity-100",
          className,
        )}
      >
        <Eye className="size-4" />
      </span>
    </Tooltip>
  );
}

// The hover and focus treatment shared by every clickable row and card.
export const clickable =
  "group cursor-pointer outline-none transition-[background-color,border-color,box-shadow,transform] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background";
