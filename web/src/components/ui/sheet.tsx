import type { ComponentProps } from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export const Sheet = SheetPrimitive.Root;
export const SheetTitle = SheetPrimitive.Title;
export const SheetDescription = SheetPrimitive.Description;
export const SheetClose = SheetPrimitive.Close;

interface SheetContentProps extends ComponentProps<typeof SheetPrimitive.Content> {
  // A sheet opened from another sheet sits above it.
  stacked?: boolean;
}

export function SheetContent({ className, children, stacked, ...props }: SheetContentProps) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className={cn("fixed inset-0 animate-fade bg-[#0b1030]/30", stacked ? "z-50" : "z-40")} />
      <SheetPrimitive.Content
        className={cn(
          "fixed inset-y-0 right-0 flex w-full max-w-2xl animate-sheet flex-col border-l bg-background shadow-2xl outline-none",
          stacked ? "z-50" : "z-40",
          className,
        )}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}
