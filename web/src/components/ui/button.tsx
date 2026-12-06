import type { ComponentProps } from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-card hover:bg-muted",
        ghost: "hover:bg-muted text-foreground",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 px-3 text-[13px] pointer-coarse:h-10",
        sm: "h-7 px-2.5 text-xs pointer-coarse:h-10",
        lg: "h-10 px-4 text-sm",
        icon: "size-8 pointer-coarse:size-10",
        "icon-sm": "size-7 pointer-coarse:size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  // Icon-only buttons say what they do on hover and focus.
  tooltip?: string;
}

export function Button({ className, variant, size, asChild, tooltip, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const iconOnly = size === "icon" || size === "icon-sm";
  const tip = tooltip ?? (iconOnly ? props["aria-label"] : undefined);

  if (!tip) return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;

  const { children, ...rest } = props;

  return (
    <Tooltip content={tip} {...rest}>
      <Comp className={cn(buttonVariants({ variant, size }), className)}>{children}</Comp>
    </Tooltip>
  );
}

export { buttonVariants };
