import { CalendarDays } from "lucide-react";
import { addDays, parseDate, toIsoDate } from "@/lib/dates";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type Preset = "7d" | "30d" | "90d" | "month" | "quarter" | "8w" | "custom";

export interface Range {
  from: string;
  to: string;
}

const labels: Record<Preset, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "8w": "Last 8 weeks",
  "90d": "Last 90 days",
  month: "This month",
  quarter: "This quarter",
  custom: "Custom range",
};

// The API answers ranges of two years at most.
const MAX_DAYS = 730;

export function rangeFor(preset: Preset, custom: Range): Range {
  const today = new Date();
  const to = toIsoDate(today);

  switch (preset) {
    case "7d":
      return { from: toIsoDate(addDays(today, -6)), to };
    case "30d":
      return { from: toIsoDate(addDays(today, -29)), to };
    case "8w":
      return { from: toIsoDate(addDays(today, -55)), to };
    case "90d":
      return { from: toIsoDate(addDays(today, -89)), to };
    case "month":
      return { from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to };
    case "quarter":
      return { from: toIsoDate(new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 1)), to };
    case "custom":
      return custom;
  }
}

interface DateRangeProps {
  preset: Preset;
  custom: Range;
  onPreset: (preset: Preset) => void;
  onCustom: (range: Range) => void;
}

export function DateRange({ preset, custom, onPreset, onCustom }: DateRangeProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={preset} onValueChange={(v) => onPreset(v as Preset)}>
        <SelectTrigger className="w-44" aria-label="Date range">
          <span className="flex items-center gap-2">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(labels) as Preset[]).map((p) => (
            <SelectItem key={p} value={p}>
              {labels[p]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {preset === "custom" ? (
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            aria-label="From"
            value={custom.from}
            min={toIsoDate(addDays(parseDate(custom.to), -MAX_DAYS))}
            max={custom.to}
            onChange={(e) => e.target.value && onCustom(clamp({ ...custom, from: e.target.value }, "from"))}
            className="w-38"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            aria-label="To"
            value={custom.to}
            min={custom.from}
            max={toIsoDate(new Date())}
            onChange={(e) => e.target.value && onCustom(clamp({ ...custom, to: e.target.value }, "to"))}
            className="w-38"
          />
          <span className="hidden text-[11.5px] text-muted-foreground xl:inline">up to 2 years</span>
        </div>
      ) : null}
    </div>
  );
}

// Keeps a custom range within two years by moving the other end, so the request is always one the API accepts.
function clamp(range: Range, changed: "from" | "to"): Range {
  const from = parseDate(range.from);
  const to = parseDate(range.to);
  const days = Math.round((to.getTime() - from.getTime()) / 86_400_000);

  if (days <= MAX_DAYS) return range;

  return changed === "from" ? { from: range.from, to: toIsoDate(addDays(from, MAX_DAYS)) } : { from: toIsoDate(addDays(to, -MAX_DAYS)), to: range.to };
}
