const DAY = 86_400_000;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

export function parseDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Server timestamps are UTC without a zone.
export function parseTimestamp(value: string | number): Date {
  if (typeof value === "number") return new Date(value * 1000);

  return new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
}

export function mondayOf(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (copy.getDay() + 6) % 7;

  copy.setDate(copy.getDate() - offset);
  return copy;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY);
}

const short = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
const long = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const month = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

export const formatShort = (value: string) => short.format(parseDate(value));
export const formatLong = (value: string) => long.format(parseDate(value));
export const formatMonth = (date: Date) => month.format(date);

export function formatAgo(value: string | number): string {
  const seconds = Math.round((parseTimestamp(value).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);

  if (abs < 60) return relative.format(seconds, "second");
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return relative.format(Math.round(seconds / 86400), "day");

  return short.format(parseTimestamp(value));
}

export function dueTone(dueOn: string | null): "overdue" | "soon" | "later" | null {
  if (!dueOn) return null;

  const days = (parseDate(dueOn).getTime() - parseDate(toIsoDate(new Date())).getTime()) / DAY;

  if (days < 0) return "overdue";
  if (days <= 2) return "soon";

  return "later";
}
