import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Page({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>;
}

interface PageBodyProps {
  children: ReactNode;
  // "reading" keeps forms and long text to a comfortable line length; everything else uses the room it has.
  width?: "full" | "reading";
  className?: string;
}

export function PageBody({ children, width = "full", className }: PageBodyProps) {
  return (
    <div className="scrollbar-thin flex-1 overflow-y-auto">
      <div className={cn("px-4 py-5 sm:px-6 sm:py-6", width === "reading" ? "max-w-3xl" : "max-w-[1600px]", className)}>{children}</div>
    </div>
  );
}
