import { useState } from "react";
import { cn } from "@/lib/utils";

export interface Series {
  name: string;
  color: string;
  values: number[];
}

interface ColumnChartProps {
  labels: string[];
  series: Series[];
  unit: string;
  height?: number;
}

function niceMax(value: number): number {
  if (value <= 4) return 4;

  const magnitude = 10 ** Math.floor(Math.log10(value / 4));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude * 4 >= value) ?? 10;
  return step * magnitude * 4;
}

// Grouped columns on one axis: a legend for identity, the last group labelled, everything else on hover.
export function ColumnChart({ labels, series, unit, height = 200 }: ColumnChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...series.flatMap((s) => s.values), 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));
  const group = 100 / labels.length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
      <div className="relative flex gap-2">
        <div className="flex w-7 shrink-0 flex-col-reverse justify-between text-right text-[11px] tabular text-muted-foreground" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height }} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-chart-grid" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {labels.map((label, i) => (
              <div
                key={label}
                className={cn("relative flex h-full items-end justify-center gap-[2px] rounded-md transition-colors", hover === i && "bg-muted/70")}
                style={{ width: `${group}%` }}
                onMouseEnter={() => setHover(i)}
              >
                {series.map((s) => (
                  <div
                    key={s.name}
                    className="w-full max-w-5 rounded-t-[4px] transition-[height] duration-500"
                    style={{ height: `${(s.values[i] / max) * 100}%`, backgroundColor: s.color, minHeight: s.values[i] > 0 ? 2 : 0 }}
                  />
                ))}
                {i === labels.length - 1 && hover === null ? (
                  <span className="absolute -top-5 text-[11px] font-medium tabular text-foreground">{series.map((s) => s.values[i]).join(" / ")}</span>
                ) : null}
              </div>
            ))}
          </div>
          {hover !== null ? (
            <div
              className="pointer-events-none absolute z-10 min-w-36 -translate-x-1/2 rounded-lg border bg-popover px-3 py-2 text-[12px] shadow-lg"
              style={{ left: `${(hover + 0.5) * group}%`, top: 4 }}
            >
              <p className="mb-1 font-medium">{labels[hover]}</p>
              {series.map((s) => (
                <p key={s.name} className="flex items-center gap-2 text-muted-foreground">
                  <span className="size-2 rounded-[2px]" style={{ backgroundColor: s.color }} />
                  <span className="flex-1">{s.name}</span>
                  <span className="font-medium tabular text-foreground">
                    {s.values[hover]} {unit}
                  </span>
                </p>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="flex pl-9 text-[11px] text-muted-foreground">
        {labels.map((label) => (
          <span key={label} className="truncate text-center" style={{ width: `${group}%` }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
