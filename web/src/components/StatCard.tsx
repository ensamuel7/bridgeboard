import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 md:grid-cols-4", className)}>{children}</div>;
}

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tooltip?: string;
  tone?: "default" | "good" | "warn" | "bad";
  trend?: number[];
  visual?: ReactNode;
  compact?: boolean;
  className?: string;
}

const tones = { default: "text-foreground", good: "text-fern", warn: "text-[#b86e00] dark:text-saffron", bad: "text-rose" };

export function StatCard({ label, value, hint, tooltip, tone = "default", trend, visual, compact, className }: StatCardProps) {
  const card = (
    <div className={cn("flex min-w-0 items-center gap-3 rounded-xl border bg-card", compact ? "px-3 py-2" : "px-4 py-3", className)}>
      {visual}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] text-muted-foreground">{label}</p>
        <p className={cn("mt-0.5 truncate leading-tight font-semibold tabular tracking-tight", compact ? "text-[17px]" : "text-[22px]", tones[tone])}>{value}</p>
        {hint ? <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{hint}</p> : null}
      </div>
      {trend && trend.length > 1 ? <Sparkline values={trend} /> : null}
    </div>
  );

  return tooltip ? <Tooltip content={tooltip}>{card}</Tooltip> : card;
}

export function Sparkline({ values, width = 64, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const max = Math.max(...values, 1);
  const step = width / (values.length - 1);
  const points = values.map((v, i) => `${(i * step).toFixed(1)},${(height - 3 - (v / max) * (height - 6)).toFixed(1)}`);
  const last = points[points.length - 1].split(",");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible" aria-hidden>
      <polyline points={points.join(" ")} fill="none" stroke="var(--chart-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--chart-1)" stroke="var(--card)" strokeWidth={2} />
    </svg>
  );
}

// A ring for one value against a target: done inside planned, with capacity as a tick when given.
export function ProgressRing({ value, total, capacity, size = 56 }: { value: number; total: number; capacity?: number; size?: number }) {
  const stroke = 6;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const scale = Math.max(total, capacity ?? 0, 1);
  const planned = Math.min(total / scale, 1);
  const done = Math.min(value / scale, 1);
  const tick = capacity ? (capacity / scale) * 360 - 90 : null;
  const center = size / 2;

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-0" role="img" aria-label={`${value} of ${total} done`}>
      <circle cx={center} cy={center} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
      <circle
        cx={center}
        cy={center}
        r={r}
        fill="none"
        stroke="var(--chart-1)"
        strokeOpacity={0.3}
        strokeWidth={stroke}
        strokeDasharray={`${planned * circumference} ${circumference}`}
        transform={`rotate(-90 ${center} ${center})`}
        strokeLinecap="round"
      />
      <circle
        cx={center}
        cy={center}
        r={r}
        fill="none"
        stroke="var(--chart-1)"
        strokeWidth={stroke}
        strokeDasharray={`${done * circumference} ${circumference}`}
        transform={`rotate(-90 ${center} ${center})`}
        strokeLinecap="round"
        className="transition-[stroke-dasharray] duration-500"
      />
      {tick !== null ? (
        <line
          x1={center}
          y1={stroke / 2 - 2}
          x2={center}
          y2={stroke + 2}
          stroke="var(--chart-2)"
          strokeWidth={2.5}
          strokeLinecap="round"
          transform={`rotate(${tick + 90} ${center} ${center})`}
        />
      ) : null}
      <text x={center} y={center + 4} textAnchor="middle" className="fill-foreground text-[12px] font-semibold tabular">
        {total > 0 ? `${Math.round((value / total) * 100)}%` : "0%"}
      </text>
    </svg>
  );
}
