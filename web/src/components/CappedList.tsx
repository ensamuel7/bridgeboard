import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/FormSheet";

interface CappedListProps<T> {
  items: T[];
  limit?: number;
  title: string;
  empty: string;
  render: (items: T[]) => ReactNode;
}

// Keeps a card to a few rows so cards in a row stay even; the rest open in a sheet that scrolls.
export function CappedList<T>({ items, limit = 6, title, empty, render }: CappedListProps<T>) {
  const [open, setOpen] = useState(false);

  if (items.length === 0) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>;

  return (
    <>
      {render(items.slice(0, limit))}
      {items.length > limit ? (
        <div className="mt-3 border-t pt-2">
          <Button variant="ghost" size="sm" className="w-full" onClick={() => setOpen(true)}>
            Show all {items.length}
          </Button>
        </div>
      ) : null}
      <FormSheet open={open} onOpenChange={setOpen} title={title} description={`${items.length} in this range`}>
        {render(items)}
      </FormSheet>
    </>
  );
}
