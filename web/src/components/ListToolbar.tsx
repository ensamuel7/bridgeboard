import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ListToolbarProps<F extends string, S extends string> {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  filters: { value: F; label: string; count?: number }[];
  filter: F;
  onFilter: (value: F) => void;
  sorts: { value: S; label: string }[];
  sort: S;
  onSort: (value: S) => void;
}

// Search, a status filter and a sort, laid out the same on every list page.
export function ListToolbar<F extends string, S extends string>({ search, onSearch, placeholder, filters, filter, onFilter, sorts, sort, onSort }: ListToolbarProps<F, S>) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground pointer-coarse:top-3" />
        <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="pl-8" />
      </div>
      <div className="flex h-8 items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 pointer-coarse:h-10">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => onFilter(f.value)}
            className={cn("h-7 shrink-0 whitespace-nowrap rounded-[5px] px-2.5 text-xs transition-colors pointer-coarse:h-9", filter === f.value ? "bg-card font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}
          >
            {f.label}
            {f.count !== undefined ? <span className="ml-1 tabular text-muted-foreground">{f.count}</span> : null}
          </button>
        ))}
      </div>
      <span className="flex-1" />
      <Select value={sort} onValueChange={(v) => onSort(v as S)}>
        <SelectTrigger className="w-44" aria-label="Sort">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sorts.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
