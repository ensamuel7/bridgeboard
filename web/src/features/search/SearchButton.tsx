import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { palette } from "@/features/search/palette";

const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export function SearchButton() {
  return (
    <>
      <button
        onClick={palette.open}
        className="hidden h-8 w-56 items-center gap-2 rounded-md border bg-background px-2.5 text-[13px] text-muted-foreground transition-colors hover:border-input hover:text-foreground lg:flex"
      >
        <Search className="size-3.5" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <kbd className="rounded border bg-muted px-1.5 text-[10.5px] font-medium">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      <Button variant="ghost" size="icon" aria-label="Search" className="lg:hidden" onClick={palette.open}>
        <Search />
      </Button>
    </>
  );
}
