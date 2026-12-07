import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "@/components/ui/field";

export function Input({ className, ...rest }: ComponentProps<"input">) {
  const props = useFieldControl(rest);

  return (
    <input
      className={cn(
        "h-8 pointer-coarse:h-10 w-full min-w-0 rounded-md border border-input bg-card px-2.5 text-[13px] shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
