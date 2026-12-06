import type { ReactNode } from "react";
import { Tooltip } from "@/components/ui/tooltip";

export interface BarItem {
  key: string | number;
  label: string;
  lead?: ReactNode;
  value: number;
  detail: string;
}

// Horizontal bars for ranked categories: label on the left, value at the end, the detail on hover.
export function BarList({ items, empty }: { items: BarItem[]; empty: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);

  if (items.length === 0) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>;

  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <Tooltip key={item.key} content={item.detail} side="left">
          <li className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-[13px]">
            <span className="flex min-w-0 items-center gap-2">
              {item.lead}
              <span className="truncate">{item.label}</span>
            </span>
            <span className="h-2.5 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-chart-1 transition-[width] duration-500" style={{ width: `${(item.value / max) * 100}%` }} />
            </span>
            <span className="text-right font-medium tabular">{item.value}</span>
          </li>
        </Tooltip>
      ))}
    </ul>
  );
}
