import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface FormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  stacked?: boolean;
}

// Radix focuses the first button by default, which is the close button when a sheet has no fields; its tooltip then
// opens and swallows the first Escape. Focus the first field instead, or the sheet itself.
function focusFirstField(event: Event) {
  event.preventDefault();

  const sheet = event.currentTarget as HTMLElement;
  const field = sheet.querySelector<HTMLElement>("input:not([type=hidden]):not(:disabled), textarea:not(:disabled), [role=combobox]:not(:disabled)");

  (field ?? sheet).focus();
}

export function FormSheet({ open, onOpenChange, title, description, children, footer, wide, stacked }: FormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent stacked={stacked} onOpenAutoFocus={focusFirstField} className={cn(wide ? "max-w-2xl" : "max-w-md")}>
        <header className="flex items-start gap-3 border-b px-5 py-4">
          <div className="min-w-0 flex-1 space-y-1">
            <SheetTitle className="text-base font-semibold tracking-tight">{title}</SheetTitle>
            <SheetDescription className={description ? "text-[13px] text-muted-foreground" : "sr-only"}>{description ?? title}</SheetDescription>
          </div>
          <SheetClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Close">
              <X />
            </Button>
          </SheetClose>
        </header>
        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <footer className="flex justify-end gap-2 border-t px-5 py-3">{footer}</footer> : null}
      </SheetContent>
    </Sheet>
  );
}
