import type { ReactElement } from "react";
import { FlaskConical } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { DEMO_OFF, useDemo } from "@/features/demo/useDemo";

export function DemoNote() {
  const demo = useDemo();

  if (!demo.on) return null;

  return (
    <div role="note" className="flex items-center justify-center gap-2 border-b bg-muted/70 px-4 py-1 text-xs text-muted-foreground">
      <FlaskConical className="size-3.5 shrink-0" />
      Public demo — resets daily
    </div>
  );
}

// The child is disabled by its caller; the wrapper keeps the tooltip working, since a disabled button gets no hover.
export function DemoLocked({ locked, children }: { locked: boolean; children: ReactElement }) {
  if (!locked) return children;

  return (
    <Tooltip content={DEMO_OFF}>
      <span tabIndex={0} className="inline-flex cursor-not-allowed">
        {children}
      </span>
    </Tooltip>
  );
}
