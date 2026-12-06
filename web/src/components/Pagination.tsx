import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, pluralize } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Page numbers with the first, last and neighbours of the current page, gaps elsewhere.
function pages(current: number, last: number): (number | "gap")[] {
  const wanted = new Set([1, last, current - 1, current, current + 1].filter((p) => p >= 1 && p <= last));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];

  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });

  return out;
}

interface PaginationProps {
  page: number;
  lastPage: number;
  total: number;
  perPage: number;
  noun: [string, string];
  onPage: (page: number) => void;
}

export function Pagination({ page, lastPage, total, perPage, noun, onPage }: PaginationProps) {
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[12.5px] text-muted-foreground tabular">
        {from}–{to} of {pluralize(total, noun[0], noun[1])}
      </p>
      {lastPage > 1 ? (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            <ChevronLeft />
          </Button>
          {pages(page, lastPage).map((p, i) =>
            p === "gap" ? (
              <span key={`gap${i}`} className="px-1 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onPage(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn("h-7 min-w-7 rounded-md px-2 text-[12.5px] tabular transition-colors pointer-coarse:h-10 pointer-coarse:min-w-10", p === page ? "bg-foreground font-medium text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
              >
                {p}
              </button>
            ),
          )}
          <Button variant="ghost" size="icon-sm" aria-label="Next page" disabled={page >= lastPage} onClick={() => onPage(page + 1)}>
            <ChevronRight />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
