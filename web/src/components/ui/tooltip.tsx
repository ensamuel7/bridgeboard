import type { ComponentProps, ReactNode } from "react";
import { Tooltip as TooltipPrimitive } from "radix-ui";

export const TooltipProvider = TooltipPrimitive.Provider;

interface TooltipProps extends Omit<ComponentProps<typeof TooltipPrimitive.Trigger>, "content"> {
  content: ReactNode;
  side?: "top" | "right" | "bottom" | "left";
}

// Extra props go to the trigger, so a tooltip can sit inside another trigger (a menu's, a popover's) without breaking it.
export function Tooltip({ content, children, side = "top", ...trigger }: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild {...trigger}>
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className="z-[60] max-w-64 animate-fade rounded-md bg-foreground px-2 py-1 text-[11.5px] font-medium text-background shadow-md"
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
