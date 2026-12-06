import { CalendarDays } from "lucide-react";
import { addDays, toIsoDate } from "@/lib/dates";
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
          <Input type="date" aria-label="From" value={custom.from} max={custom.to} onChange={(e) => e.target.value && onCustom({ ...custom, from: e.target.value })} className="w-38" />
          <span className="text-xs text-muted-foreground">to</span>
          <Input type="date" aria-label="To" value={custom.to} min={custom.from} onChange={(e) => e.target.value && onCustom({ ...custom, to: e.target.value })} className="w-38" />
        </div>
      ) : null}
    </div>
  );
}
