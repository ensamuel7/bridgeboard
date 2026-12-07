import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { useFieldControl } from "@/components/ui/field";

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  const props = useFieldControl(rest);

  return (
    <textarea
      className={cn(
        "min-h-20 w-full rounded-md border border-input bg-card px-2.5 py-2 text-[13px] shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25",
        className,
      )}
      {...props}
    />
  );
}
