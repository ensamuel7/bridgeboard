import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DataColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  sortable?: boolean;
  // On phones each row becomes a card: one column titles it, the rest are labelled lines unless hidden here.
  hideOnMobile?: boolean;
}

export interface Sort {
  key: string;
  direction: "asc" | "desc";
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string | number;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  empty?: ReactNode;
  busy?: boolean;
  caption: string;
  // The column that titles each card on phones; the first column when not given.
  mobileLead?: string;
}

function SortIcon({ active, direction }: { active: boolean; direction: Sort["direction"] }) {
  if (!active) return <ArrowUpDown className="size-3 opacity-40" />;
  return direction === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />;
}

// A plain table with a sticky header on wide screens, and the same rows as stacked cards on phones.
export function DataTable<T>({ rows, columns, rowKey, sort, onSort, empty, busy, caption, mobileLead }: DataTableProps<T>) {
  if (rows.length === 0) return <>{empty}</>;

  const toggle = (key: string) => onSort?.({ key, direction: sort?.key === key && sort.direction === "desc" ? "asc" : "desc" });
  const lead = columns.find((c) => c.key === mobileLead) ?? columns[0];
  const rest = columns.filter((c) => c !== lead);

  return (
    <div className={cn("overflow-clip rounded-xl border bg-card transition-opacity", busy && "opacity-60")}>
      <table className="hidden w-full border-collapse text-left text-[13px] md:table">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
          <tr className="border-b">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                aria-sort={sort?.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                className={cn("h-9 px-4 text-[12px] font-medium whitespace-nowrap text-muted-foreground", column.className)}
              >
                {column.sortable && onSort ? (
                  <button onClick={() => toggle(column.key)} className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground">
                    {column.header}
                    <SortIcon active={sort?.key === column.key} direction={sort?.direction ?? "desc"} />
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="transition-colors hover:bg-muted/50">
              {columns.map((column) => (
                <td key={column.key} className={cn("px-4 py-2.5 align-middle leading-relaxed", column.className)}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="space-y-1.5 px-4 py-3">
            <div className="text-[13.5px] font-medium">{lead.cell(row)}</div>
            {rest
              .filter((c) => !c.hideOnMobile)
              .map((column) => (
                <div key={column.key} className="flex items-start gap-3 text-[13px]">
                  <span className="w-16 shrink-0 text-[12px] text-muted-foreground">{column.header}</span>
                  <span className="min-w-0 flex-1">{column.cell(row)}</span>
                </div>
              ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
