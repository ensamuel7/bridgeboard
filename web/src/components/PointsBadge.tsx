import { cn } from "@/lib/utils";

export function PointsBadge({ points, className }: { points: number | null; className?: string }) {
  if (points === null || points === undefined) return null;

  return (
    <span
      title={`${points} points`}
      className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron-soft px-1.5 text-[11px] font-semibold tabular text-[#9a5b00] dark:text-saffron", className)}
    >
      {points}
    </span>
  );
}
